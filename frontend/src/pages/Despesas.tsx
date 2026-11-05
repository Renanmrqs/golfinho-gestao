import Icon from '../components/Icon'

type DespesasProps = {
  onOpenDashboard: () => void
}

export default function Despesas ({ onOpenDashboard }: DespesasProps) {
    return (
        <>
        <section className="card mt-7">
              <div className="empty-state py-12">
                <span className="empty-icon">
                  <Icon name={"despesas"} />
                </span>
                <span className="soft-badge mb-4">Em construção</span>


                <button
                  className="secondary-button mt-6"
                  onClick={onOpenDashboard}
                >
                  Voltar ao dashboard
                </button>
              </div>
            </section>
        </>
    )
}
