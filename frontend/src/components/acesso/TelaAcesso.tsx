import { useState } from 'react'
import type { FormEvent } from 'react'
import LogoGolfinho from '../LogoGolfinho'
import type { Perfil } from '../../types/acesso'

interface Props {
  etapa: 'carregando' | 'entrada' | 'perfis' | 'erro'
  perfis: Perfil[]
  ocupado: boolean
  erro: string
  onEntrar: (senha: string) => Promise<void>
  onSelecionar: (id: string) => void
  onRecarregar: () => void
  onSair: () => void
}

export default function TelaAcesso(props: Props) {
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await props.onEntrar(senha)
    setSenha('')
    setMostrarSenha(false)
  }

  return (
    <main className="access-page">
      <section className="card access-card" aria-labelledby="titulo-acesso" aria-busy={props.ocupado}>
        <span className="icon-tile mb-6"><LogoGolfinho /></span>
        <p className="eyebrow">PEIXARIA GOLFINHO</p>
        <h1 id="titulo-acesso">{props.etapa === 'perfis' ? 'Quem está usando?' : 'Bem-vindo ao Golfinho'}</h1>
        <p className="mt-3 text-sm text-muted">
          {props.etapa === 'perfis' ? 'Escolha seu nome para continuar.' : 'Entre para organizar a rotina da peixaria.'}
        </p>
        {props.erro && <p className="access-error" role="alert">{props.erro}</p>}
        {props.etapa === 'carregando' && <p className="mt-6" role="status">Conferindo seu acesso…</p>}
        {props.etapa === 'erro' && (
          <button className="primary-button" onClick={props.onRecarregar} disabled={props.ocupado}>Tentar novamente</button>
        )}
        {props.etapa === 'entrada' && (
          <form onSubmit={enviar} className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-semibold" htmlFor="senha-acesso">Senha de acesso</label>
              <button
                type="button"
                className="text-xs font-bold text-ocean hover:underline"
                onClick={() => setMostrarSenha((atual) => !atual)}
                disabled={props.ocupado}
              >
                {mostrarSenha ? 'Ocultar' : 'Mostrar senha'}
              </button>
            </div>
            <input id="senha-acesso" className="form-input" type={mostrarSenha ? 'text' : 'password'} autoComplete="current-password"
              value={senha} onChange={(event) => setSenha(event.target.value)} required maxLength={256}
              disabled={props.ocupado} autoFocus />
            <button className="primary-button w-full" type="submit" disabled={props.ocupado}>
              {props.ocupado ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        )}
        {props.etapa === 'perfis' && (
          <div className="mt-6">
            <div className="grid grid-cols-2 gap-3" aria-label="Perfis disponíveis">
              {props.perfis.map((perfil) => (
                <button key={perfil.id} className="access-profile" disabled={props.ocupado}
                  onClick={() => props.onSelecionar(perfil.id)}>{perfil.nome}</button>
              ))}
            </div>
            {props.perfis.length === 0 && <p className="text-sm text-muted">Nenhum perfil disponível.</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="secondary-button" onClick={props.onRecarregar} disabled={props.ocupado}>Atualizar lista</button>
              <button className="secondary-button" onClick={props.onSair} disabled={props.ocupado}>Sair</button>
            </div>
          </div>
        )}
        <p className="mt-7 text-xs leading-relaxed text-muted">
          Acesso exclusivo da equipe · Peixaria Golfinho{import.meta.env.DEV ? ' · Ambiente local' : ''}
        </p>
      </section>
    </main>
  )
}
