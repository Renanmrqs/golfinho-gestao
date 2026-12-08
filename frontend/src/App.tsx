import { useEffect, useRef, useState } from 'react'
import Icon from './components/Icon'
import LogoGolfinho from './components/LogoGolfinho'
import BannerInstalacaoPwa from './components/BannerInstalacaoPwa'
import { useConfirmarDescarte } from './hooks/SessaoNavegacao'
import { useInstalacaoPwa } from './hooks/useInstalacaoPwa'
import Dashboard from './pages/Dashboard'
import Temporada from './pages/Temporada'
import Fechamentos from './pages/Fechamentos'
import Despesas from './pages/Despesas'
import ContasApagar from './pages/ContasApagar'
import Historico from './pages/Historico'
import { listarPerfis } from './services/acessoApi'
import type { Fechamento } from './types/fechamentos'
import type { Perfil } from './types/acesso'
import { caminhoDaPagina, paginaDaUrl, tituloDaPagina } from './utils/rotas'
import type { PaginaApp } from './utils/rotas'

const navigation: { id: PaginaApp; label: string; description: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Uma visão simples do seu negócio.',
  },
  {
    id: 'temporada',
    label: 'Temporada',
    description: 'Comparativo de vendas da temporada contra o ano anterior.',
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
  {
    id: 'historico',
    label: 'Histórico',
    description: 'Quem criou, editou ou removeu cada lançamento.',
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
  const [page, setPage] = useState<PaginaApp>(() => paginaDaUrl(window.location.pathname))
  const [menuOpen, setMenuOpen] = useState(false)
  const [fechamentoSelecionado, setFechamentoSelecionado] = useState<Fechamento | null>(null)
  const confirmarDescarte = useConfirmarDescarte()
  const { podeInstalar, ehIos, dicaIosAberta, instalar } = useInstalacaoPwa()
  const [contaSelecionadaId, setContaSelecionadaId] = useState<string | null>(null)
  const [mapaPerfis, setMapaPerfis] = useState<Record<string, string>>(() => ({
    [perfil.id]: perfil.nome,
  }))
  const paginaAtualRef = useRef(page)
  const confirmarRef = useRef(confirmarDescarte)
  paginaAtualRef.current = page
  confirmarRef.current = confirmarDescarte
  const current = navigation.find((item) => item.id === page)!

  useEffect(() => {
    setMapaPerfis((atual) => ({ ...atual, [perfil.id]: perfil.nome }))
  }, [perfil.id, perfil.nome])

  useEffect(() => {
    let cancelado = false
    void listarPerfis()
      .then((lista) => {
        if (cancelado) return
        setMapaPerfis((atual) => {
          const proximo = { ...atual }
          for (const item of lista) proximo[item.id] = item.nome
          return proximo
        })
      })
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    document.title = tituloDaPagina(page)
    const esperado = caminhoDaPagina(page)
    if (window.location.pathname !== esperado) {
      window.history.replaceState(null, '', esperado)
    }
  }, [page])

  useEffect(() => {
    const aoMudarHistorico = () => {
      const destino = paginaDaUrl(window.location.pathname)
      if (destino === paginaAtualRef.current) return
      if (!confirmarRef.current()) {
        window.history.pushState(null, '', caminhoDaPagina(paginaAtualRef.current))
        return
      }
      setContaSelecionadaId(null)
      setFechamentoSelecionado(null)
      setMenuOpen(false)
      setPage(destino)
    }
    window.addEventListener('popstate', aoMudarHistorico)
    return () => window.removeEventListener('popstate', aoMudarHistorico)
  }, [])

  function navigate(next: PaginaApp) {
    if (next === page && !fechamentoSelecionado && !contaSelecionadaId) {
      setMenuOpen(false)
      return true
    }
    if (!confirmarDescarte()) return false
    setContaSelecionadaId(null)
    setFechamentoSelecionado(null)
    setPage(next)
    setMenuOpen(false)
    const destino = caminhoDaPagina(next)
    if (window.location.pathname !== destino) {
      window.history.pushState(null, '', destino)
    }
    return true
  }

  function abrirEdicao(fechamento: Fechamento) {
    if (!navigate('fechamentos')) return
    setFechamentoSelecionado(fechamento)
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>

      <aside
        className={`sidebar ${
          page === 'dashboard' || page === 'fechamentos' || page === 'temporada'
            ? 'hidden lg:flex lg:flex-col'
            : ''
        }`}
      >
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
              <LogoGolfinho />
            </span>
            <span>
              golfinho
              <span className="brand-subtitle">GESTÃO</span>
            </span>
          </a>
          <button
            className="menu-toggle lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? 'Fechar' : 'Menu'}
          </button>
        </div>

        <nav
          id="navegacao"
          aria-label="Navegação principal"
          className="mt-8 hidden lg:block"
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

          {podeInstalar && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <button
                type="button"
                className="install-app-btn"
                onClick={() => void instalar()}
              >
                <Icon name="install" />
                Instalar no celular
              </button>
              {dicaIosAberta && (
                <p className="mt-2.5 rounded-lg bg-white/10 p-3 text-xs leading-relaxed text-teal-100">
                  No iPhone/iPad: toque em <strong>Compartilhar</strong> no navegador e escolha{' '}
                  <strong>Adicionar à Tela de Início</strong>.
                </p>
              )}
            </div>
          )}
        </nav>

        <div className="sidebar-footer hidden lg:block">
          <span className="status-dot" /> Peixaria Golfinho
          <p>Mais clareza na sua rotina.</p>
          <span className="version">Golfinho Gestão · v1.0</span>
        </div>
      </aside>

      {menuOpen && (
        <div
          id="menu-mobile"
          className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false)
          }}
        >
          <div className="flex h-full w-72 max-w-[85vw] flex-col bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a2239] text-teal-300">
                  <LogoGolfinho className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold leading-tight text-slate-900">Peixaria Golfinho</p>
                  <p className="text-xs font-medium text-slate-500">Perfil: {perfil.nome}</p>
                </div>
              </div>
              <button
                type="button"
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                onClick={() => setMenuOpen(false)}
              >
                Fechar
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu mobile">
              {navigation.map((item) => {
                const ativo = page === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={ativo ? 'page' : undefined}
                    onClick={() => navigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-bold transition ${
                      ativo
                        ? 'bg-slate-100 text-[#0a2239]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon name={item.id} className="h-5 w-5" />
                    {item.label}
                  </button>
                )
              })}

              {podeInstalar && (
                <div className="pt-3">
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-50 px-3.5 py-3 text-sm font-bold text-teal-800 transition hover:bg-teal-100"
                    onClick={() => void instalar()}
                  >
                    <Icon name="install" className="h-4 w-4" />
                    Instalar no celular
                  </button>
                  {dicaIosAberta && (
                    <p className="mt-2 rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
                      No iPhone/iPad: toque em <strong>Compartilhar</strong> e escolha{' '}
                      <strong>Adicionar à Tela de Início</strong>.
                    </p>
                  )}
                </div>
              )}
            </nav>

            <div className="border-t border-slate-200 p-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  disabled={ocupado}
                  onClick={() => {
                    setMenuOpen(false)
                    if (confirmarDescarte()) void onTrocarPerfil()
                  }}
                >
                  Trocar perfil
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
                  disabled={ocupado}
                  onClick={() => {
                    setMenuOpen(false)
                    if (confirmarDescarte()) void onSair()
                  }}
                >
                  Sair
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="min-w-0">
        <header className="topbar hidden lg:flex">
          <span>
            Peixaria Golfinho{' '}
            <span className="hidden sm:inline text-muted">/ Visão financeira</span>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {import.meta.env.DEV && <span className="demo-badge">Ambiente local</span>}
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
          className={`mx-auto max-w-7xl px-5 pb-28 sm:px-9 lg:py-10 ${
            page === 'dashboard' || page === 'fechamentos' || page === 'temporada' ? 'pt-0' : 'pt-8'
          }`}
          tabIndex={-1}
        >
          {page !== 'dashboard' && page !== 'fechamentos' && page !== 'temporada' && (
            <div className="mb-6">
              <p className="eyebrow">SEU NEGÓCIO, MAIS ORGANIZADO</p>
              <h1 key={page}>{current.label}</h1>
              <p className="mt-2 text-muted">{current.description}</p>
            </div>
          )}

          <BannerInstalacaoPwa
            podeInstalar={podeInstalar}
            ehIos={ehIos}
            dicaIosAberta={dicaIosAberta}
            onInstalar={instalar}
          />

          {erroAcesso && <p className="access-error" role="alert">{erroAcesso}</p>}

          {page === 'dashboard' && (
            <Dashboard
              nomePerfil={perfil.nome}
              mapaPerfis={mapaPerfis}
              onOpenFechamentos={() => navigate('fechamentos')}
              onOpenDespesas={() => navigate('despesas')}
              onOpenContas={() => navigate('contas')}
              onEditarFechamento={abrirEdicao}
              onAbrirMenu={() => setMenuOpen(true)}
            />
          )}

          {page === 'temporada' && (
            <Temporada onAbrirMenu={() => setMenuOpen(true)} />
          )}

          {page === 'fechamentos' && (
            <Fechamentos
              key={fechamentoSelecionado?.id ?? 'novo'}
              fechamentoInicial={fechamentoSelecionado}
              perfilId={perfil.id}
              mapaPerfis={mapaPerfis}
              onOpenDashboard={() => navigate('dashboard')}
              onAbrirMenu={() => setMenuOpen(true)}
            />
          )}

          {page === 'despesas' && (
            <Despesas
              mapaPerfis={mapaPerfis}
              onOpenDashboard={() => navigate('dashboard')}
              onOpenContas={(id) => { if (navigate('contas')) setContaSelecionadaId(id) }}
            />
          )}

          {page === 'contas' && (
            <ContasApagar
              contaSelecionadaId={contaSelecionadaId}
              mapaPerfis={mapaPerfis}
              onOpenDashboard={() => navigate('dashboard')}
            />
          )}

          {page === 'historico' && (
            <Historico onOpenDashboard={() => navigate('dashboard')} />
          )}
          <footer className="page-footer hidden lg:flex">
            Golfinho Gestão <span>Feito para simplificar o dia a dia.</span>
          </footer>
        </main>
      </div>

      <nav className="mobile-bottom-nav no-print lg:hidden" aria-label="Navegação rápida">
        {(
          [
            { id: 'dashboard', label: 'Início' },
            { id: 'fechamentos', label: 'Fechamentos' },
            { id: 'despesas', label: 'Despesas' },
            { id: 'contas', label: 'Contas' },
            { id: 'temporada', label: 'Temporada' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mobile-bottom-nav-item ${page === item.id ? 'active' : ''}`}
            aria-current={page === item.id ? 'page' : undefined}
            onClick={() => navigate(item.id)}
          >
            <Icon name={item.id} className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
