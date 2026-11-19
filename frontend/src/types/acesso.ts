export interface Perfil {
  id: string
  nome: string
}

export interface SessaoAcesso {
  expira_em: string
  perfil: Perfil | null
}
