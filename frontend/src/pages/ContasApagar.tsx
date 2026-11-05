import Icon from '../components/Icon'

type ContasApagarProps = {
  onOpenDashboard: () => void
}

export default function ContasApagar ({ onOpenDashboard }: ContasApagarProps) {
    return (
        <>
        <section className="card mt-7">
              <div className="empty-state py-12">
                <span className="empty-icon">
                  <Icon name={"contas"} />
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
