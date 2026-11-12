import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'

type Sessao = {
  filtros: Map<string, unknown>
  alterado: { current: boolean }
}
const Contexto = createContext<Sessao | null>(null)

export function SessaoNavegacao({ children }: { children: ReactNode }) {
  const [filtros] = useState(() => new Map<string, unknown>())
  const alterado = useRef(false)
  return <Contexto.Provider value={{ filtros, alterado }}>{children}</Contexto.Provider>
}

function useSessao() {
  const sessao = useContext(Contexto)
  if (!sessao) throw new Error('Sessão de navegação ausente.')
  return sessao
}

// A memória pertence ao App e desaparece ao recarregar a página.
export function useFiltroSessao<T>(chave: string, inicial: T): [T, Dispatch<SetStateAction<T>>] {
  const { filtros } = useSessao()
  const [valor, definir] = useState<T>(() => filtros.has(chave) ? filtros.get(chave) as T : inicial)
  const alterar: Dispatch<SetStateAction<T>> = (proximo) => {
    const anterior = filtros.has(chave) ? filtros.get(chave) as T : inicial
    const novo = typeof proximo === 'function'
      ? (proximo as (valor: T) => T)(anterior) : proximo
    filtros.set(chave, novo)
    definir(novo)
  }
  return [valor, alterar]
}

export function useConfirmarDescarte() {
  const { alterado } = useSessao()
  return () => !alterado.current || window.confirm('Há alterações não salvas. Descartar e continuar?')
}

export function useFormularioProtegido(campos: string[]) {
  const { alterado } = useSessao()
  const assinatura = JSON.stringify(campos)
  const base = useRef(assinatura)
  const pendente = assinatura !== base.current
  // Atualiza antes de qualquer clique que possa sair do formulário.
  useLayoutEffect(() => {
    alterado.current = pendente
    if (!pendente) return
    const proteger = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', proteger)
    return () => {
      alterado.current = false
      window.removeEventListener('beforeunload', proteger)
    }
  }, [alterado, pendente])

  return (novosCampos: string[]) => {
    base.current = JSON.stringify(novosCampos)
    alterado.current = false
  }
}
