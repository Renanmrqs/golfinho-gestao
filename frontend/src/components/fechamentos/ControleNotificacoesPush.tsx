import Icon from '../Icon'
import { useNotificacoesPush } from '../../hooks/useNotificacoesPush'

export default function ControleNotificacoesPush({ perfilId }: { perfilId: string }) {
  const { estado, carregando, aviso, ativar, desativar, testar } = useNotificacoesPush(perfilId)

  if (estado === 'indisponivel') return null

  return (
    <section className="card mt-6 border-sky-200/80 bg-slate-50/70">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="icon-tile mt-0.5">
            <Icon name="bell" />
          </span>
          <div>
            <h2 className="text-base">
              {estado === 'ativo'
                ? 'Alertas de fechamento ativos neste aparelho'
                : 'Receber notificação quando um fechamento for salvo'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {estado === 'requer-instalacao-ios'
                ? 'No iPhone, adicione primeiro o Golfinho à Tela de Início (Compartilhar → Adicionar à Tela de Início) para habilitar alertas.'
                : estado === 'bloqueado'
                  ? 'As notificações estão bloqueadas nas permissões do navegador deste aparelho.'
                  : estado === 'ativo'
                    ? 'Sempre que alguém salvar ou corrigir um fechamento diário, este aparelho receberá o aviso com o valor total.'
                    : 'Ative uma vez neste celular para ser avisado automaticamente quando o caixa do dia for lançado.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {estado === 'desativado' && (
            <button
              type="button"
              className="primary-button mt-0"
              disabled={carregando}
              onClick={() => void ativar()}
            >
              <Icon name="bell" />
              {carregando ? 'Ativando…' : 'Ativar neste celular'}
            </button>
          )}
          {estado === 'ativo' && (
            <>
              <button
                type="button"
                className="secondary-button"
                disabled={carregando}
                onClick={() => void testar()}
              >
                {carregando ? 'Enviando…' : 'Testar alerta agora'}
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={carregando}
                onClick={() => void desativar()}
              >
                Desativar
              </button>
            </>
          )}
        </div>
      </div>

      {aviso && (
        <p role="status" className="mt-3 text-xs font-bold text-teal-800">
          {aviso}
        </p>
      )}
    </section>
  )
}
