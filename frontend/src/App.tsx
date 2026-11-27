import { useState } from 'react'
import Icon from './components/Icon'
import { useConfirmarDescarte } from './hooks/SessaoNavegacao'
import Dashboard from './pages/Dashboard'
import Fechamentos from './pages/Fechamentos'
import Despesas from './pages/Despesas'
import ContasApagar from './pages/ContasApagar'
import type { Fechamento } from './types/fechamentos'
import type { Perfil } from './types/acesso'

type Page = 'dashboard' | 'fechamentos' | 'despesas' | 'contas'

const navigation: { id: Page; label: string; description: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Uma visão simples do seu negócio.',
  },
  {
    id: 'fechamentos',
    label: 'Fechamentos diários',
    description: 'Os recebimentos de cada dia, em um só lugar.',
  },
  {
    id: 'despesas',
    label: 'Despesas',
    description: 'Organize os gastos da peixaria.',
  },
  {
    id: 'contas',
    label: 'Contas a pagar',
    description: 'Acompanhe os próximos vencimentos.',
  },
]

interface Props {
  perfil: Perfil
  ocupado: boolean
  erroAcesso: string
  onTrocarPerfil: () => Promise<void>
  onSair: () => Promise<void>
}

export default function App({ perfil, ocupado, erroAcesso, onTrocarPerfil, onSair }: Props) {
  const [page, setPage] = useState<Page>('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [fechamentoSelecionado, setFechamentoSelecionado] = useState<Fechamento | null>(null)
  const confirmarDescarte = useConfirmarDescarte()
  const [contaSelecionadaId, setContaSelecionadaId] = useState<string | null>(null)
  const current = navigation.find((item) => item.id === page)!

  function navigate(next: Page) {
    if (!confirmarDescarte()) return false
    setContaSelecionadaId(null)
    setFechamentoSelecionado(null)
    setPage(next)
    setMenuOpen(false)
    return true
  }

  function abrirEdicao(fechamento: Fechamento) {
    if (!navigate('fechamentos')) return
    setFechamentoSelecionado(fechamento)
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>

      <aside className="sidebar">
        <div className="flex items-center justify-between gap-4">
          <a
            className="brand"
            href="#"
            aria-label="Golfinho Gestão, início"
            onClick={(event) => {
              event.preventDefault()
              navigate('dashboard')
            }}
          >
            <span className="brand-mark">
              <Icon name="wave" />
            </span>
            <span>
              golfinho
              <span className="brand-subtitle">GESTÃO</span>
            </span>
          </a>
          <button
            className="menu-toggle lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="navegacao"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? 'Fechar' : 'Menu'}
          </button>
        </div>

        <nav
          id="navegacao"
          aria-label="Navegação principal"
          className={`${menuOpen ? 'block' : 'hidden'} mt-8 lg:block`}
        >
          <p className="nav-label">PRINCIPAL</p>
          <div className="space-y-2">
            {navigation.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? 'active' : ''}`}
                aria-current={page === item.id ? 'page' : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon name={item.id} />
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer hidden lg:block">
          <span className="status-dot" /> Peixaria Golfinho
          <p>Mais clareza na sua rotina.</p>
          <span className="version">MVP · v0.1</span>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="topbar">
          <span>
            Peixaria Golfinho{' '}
            <span className="hidden sm:inline text-muted">/ Visão financeira</span>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="demo-badge">Desenvolvimento</span>
            <span className="font-semibold">{perfil.nome}</span>
            <button className="secondary-button" disabled={ocupado} onClick={() => {
              if (confirmarDescarte()) void onTrocarPerfil()
            }}>Trocar perfil</button>
            <button className="secondary-button" disabled={ocupado} onClick={() => {
              if (confirmarDescarte()) void onSair()
            }}>Sair</button>
          </div>
        </header>

        <main
          id="conteudo"
          className="mx-auto max-w-7xl px-5 py-8 sm:px-9 lg:py-10"
          tabIndex={-1}
        >
          <div className="mb-8">
            <p className="eyebrow">SEU NEGÓCIO, MAIS ORGANIZADO</p>
            <h1 key={page}>{current.label}</h1>
            <p className="mt-2 text-muted">{current.description}</p>
          </div>

          <div className="demo-notice">
            <span className="notice-symbol" aria-hidden="true">i</span>
            <p>
              <strong>Ambiente de desenvolvimento conectado à API.</strong>{' '}
              Use apenas dados fictícios até concluir a publicação HTTPS e a
              conferência de backup para operação real.
            </p>
          </div>
          {erroAcesso && <p className="access-error" role="alert">{erroAcesso}</p>}

          {page === 'dashboard' && (
            <Dashboard
              nomePerfil={perfil.nome}
              onOpenFechamentos={() => navigate('fechamentos')}
              onOpenDespesas={() => navigate('despesas')}
              onOpenContas={() => navigate('contas')}
              onEditarFechamento={abrirEdicao}
            />
          )}

          {page === 'fechamentos' && (
            <Fechamentos
              key={fechamentoSelecionado?.data ?? 'novo'}
              fechamentoInicial={fechamentoSelecionado}
              onOpenDashboard={() => navigate('dashboard')}
            />
          )}

          {page === 'despesas' && (
            <Despesas onOpenDashboard={() => navigate('dashboard')} onOpenContas={(id) => { if (navigate('contas')) setContaSelecionadaId(id) }} />
          )}

          {page === 'contas' && (
            <ContasApagar contaSelecionadaId={contaSelecionadaId} onOpenDashboard={() => navigate('dashboard')} />
          )}
          <footer className="page-footer">
            Golfinho Gestão <span>Feito para simplificar o dia a dia.</span>
          </footer>
        </main>
      </div>
    </div>
  )
}
