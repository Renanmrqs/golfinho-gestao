import Icon from '../Icon'
import { useNotificacoesPush } from '../../hooks/useNotificacoesPush'

type ControleNotificacoesPushProps = {
  perfilId: string
  exibirQuando?: 'inativo' | 'ativo' | 'sempre'
}

export default function ControleNotificacoesPush({
  perfilId,
  exibirQuando = 'sempre',
}: ControleNotificacoesPushProps) {
  const { estado, carregando, aviso, ativar, desativar, testar } = useNotificacoesPush(perfilId)

  if (estado === 'indisponivel') return null
  if (exibirQuando === 'inativo' && estado === 'ativo') return null
  if (exibirQuando === 'ativo' && estado !== 'ativo') return null

  // Quando já está ativo, exibe apenas uma barra discreta no rodapé sem competir com o conteúdo.
  if (estado === 'ativo') {
    return (
      <div className="-mx-5 border-t border-slate-100 bg-white px-5 py-3.5 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border lg:border-slate-200/90">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
            <Icon name="bell" className="h-4 w-4" />
            Alertas de fechamento ativos neste celular
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="font-semibold text-ocean underline-offset-2 hover:underline disabled:opacity-50"
              disabled={carregando}
              onClick={() => void testar()}
            >
              {carregando ? 'Enviando…' : 'Testar alerta'}
            </button>
            <button
              type="button"
              className="font-semibold text-muted underline-offset-2 hover:text-red-700 hover:underline disabled:opacity-50"
              disabled={carregando}
              onClick={() => void desativar()}
            >
              Desativar
            </button>
          </div>
        </div>
        {aviso && (
          <p role="status" className="mt-2 text-xs font-semibold text-teal-800">
            {aviso}
          </p>
        )}
      </div>
    )
  }

  // Quando ainda não está ativo, exibe um aviso compacto e sutil para facilitar a ativação.
  return (
    <section className="-mx-5 border-b border-slate-200/80 bg-sky-50/70 px-5 py-3.5 sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border lg:border-sky-200/80 lg:bg-white/90">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-ocean">
            <Icon name="bell" className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-navy">
              {estado === 'bloqueado'
                ? 'Notificações bloqueadas neste aparelho'
                : estado === 'requer-instalacao-ios'
                  ? 'Adicione o app à Tela de Início para receber alertas'
                  : 'Receber alerta no celular quando o fechamento for salvo'}
            </p>
            {(estado === 'bloqueado' || estado === 'requer-instalacao-ios') && (
              <p className="mt-0.5 text-xs text-muted">
                {estado === 'requer-instalacao-ios'
                  ? 'No iPhone, toque em Compartilhar → Adicionar à Tela de Início.'
                  : 'Libere as permissões de notificação nas configurações do navegador.'}
              </p>
            )}
          </div>
        </div>

        {estado === 'desativado' && (
          <button
            type="button"
            className="secondary-button shrink-0"
            style={{ minHeight: '40px', padding: '8px 14px', fontSize: '13.5px' }}
            disabled={carregando}
            onClick={() => void ativar()}
          >
            <Icon name="bell" className="h-4 w-4" />
            <span>{carregando ? 'Ativando…' : 'Ativar alertas'}</span>
          </button>
        )}
      </div>

      {aviso && (
        <p role="status" className="mt-2 text-xs font-semibold text-teal-800">
          {aviso}
        </p>
      )}
    </section>
  )
}
