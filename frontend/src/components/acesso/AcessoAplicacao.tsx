import { useCallback, useEffect, useRef, useState } from 'react'
import App from '../../App'
import * as api from '../../services/acessoApi'
import { aoPerderAutorizacao } from '../../services/apiFinanceira'
import type { Perfil, SessaoAcesso } from '../../types/acesso'
import TelaAcesso from './TelaAcesso'

type Etapa = 'carregando' | 'entrada' | 'perfis' | 'pronto' | 'erro'

export default function AcessoAplicacao() {
  const [etapa, setEtapa] = useState<Etapa>('carregando')
  const [sessao, setSessao] = useState<SessaoAcesso | null>(null)
  const [perfilAplicacao, setPerfilAplicacao] = useState<Perfil | null>(null)
  const [perfis, setPerfis] = useState<Perfil[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const versao = useRef(0)

  function falhou(causa: unknown) {
    setErro(causa instanceof Error ? causa.message : 'Não foi possível concluir. Tente novamente.')
    if (causa instanceof api.ErroAcesso && causa.status === 401) {
      setSessao(null)
      setEtapa('entrada')
    }
  }

  const carregar = useCallback(async (signal?: AbortSignal) => {
    const atual = ++versao.current
    setErro('')
    setOcupado(true)
    try {
      const acesso = await api.consultarSessao(signal)
      const lista = acesso.perfil ? [] : await api.listarPerfis()
      if (signal?.aborted || atual !== versao.current) return
      setSessao(acesso)
      if (acesso.perfil) setPerfilAplicacao(acesso.perfil)
      setPerfis(lista)
      setEtapa(acesso.perfil ? 'pronto' : 'perfis')
    } catch (causa) {
      if (signal?.aborted || atual !== versao.current) return
      if (causa instanceof api.ErroAcesso && causa.status === 401) {
        setSessao(null)
        setEtapa('entrada')
      } else {
        falhou(causa)
        setEtapa('erro')
      }
    } finally {
      if (!signal?.aborted && atual === versao.current) setOcupado(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void carregar(controller.signal)
    return () => controller.abort()
  }, [carregar])

  useEffect(() => {
    return aoPerderAutorizacao((status) => {
      if (status === 401) {
        setSessao(null)
        setEtapa('entrada')
        setErro('Sua sessão terminou. Entre novamente. Seu preenchimento continua nesta aba.')
        return
      }
      void carregar()
    })
  }, [carregar])

  useEffect(() => {
    if (!sessao) return
    const conferir = () => {
      if (Date.now() >= Date.parse(sessao.expira_em)) {
        setSessao(null)
        setEtapa('entrada')
        setErro('Sua sessão terminou. Entre novamente. Seu preenchimento continua nesta aba.')
      }
    }
    const timer = window.setInterval(conferir, 30_000)
    window.addEventListener('focus', conferir)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', conferir) }
  }, [sessao])

  async function executar(acao: () => Promise<void>) {
    ++versao.current
    setOcupado(true)
    setErro('')
    try { await acao() } catch (causa) { falhou(causa) } finally { setOcupado(false) }
  }

  async function entrar(senha: string) {
    await executar(async () => {
      const acesso = await api.entrar(senha)
      setSessao(acesso)
      setEtapa('perfis')
      setPerfis(await api.listarPerfis())
    })
  }

  async function selecionar(id: string) {
    await executar(async () => {
      const acesso = await api.selecionarPerfil(id)
      if (!acesso.perfil) throw new Error('Escolha um perfil disponível.')
      setSessao(acesso)
      setPerfilAplicacao(acesso.perfil)
      setEtapa('pronto')
    })
  }

  async function trocar() {
    await executar(async () => {
      setPerfis(await api.listarPerfis())
      setEtapa('perfis')
    })
  }

  async function sair() {
    await executar(async () => {
      try { await api.sair() } catch (causa) {
        if (!(causa instanceof api.ErroAcesso && causa.status === 401)) throw causa
      }
      setSessao(null)
      setPerfilAplicacao(null)
      setPerfis([])
      setEtapa('entrada')
    })
  }

  return (
    <>
      {perfilAplicacao && (
        <div hidden={etapa !== 'pronto'}>
          <App perfil={perfilAplicacao} ocupado={ocupado} erroAcesso={erro} onTrocarPerfil={trocar} onSair={sair} />
        </div>
      )}
      {etapa !== 'pronto' && (
        <TelaAcesso etapa={etapa} perfis={perfis} ocupado={ocupado} erro={erro} onEntrar={entrar}
          onSelecionar={selecionar} onRecarregar={() => void (etapa === 'perfis' ? trocar() : carregar())} onSair={() => void sair()} />
      )}
    </>
  )
}
