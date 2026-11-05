import Icon from '../components/Icon'
import { useEffect, useState } from 'react'
import type { Fechamento } from '../types/fechamentos'
import { carregarFechamentos } from '../services/fechamentosStorage'

type DashboardProps = {
  onOpenFechamentos: () => void
  onEditarFechamento: (fechamento: Fechamento) => void
}

export default function Dashboard({ onOpenFechamentos, onEditarFechamento }: DashboardProps) {
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([])
  const [erro, setErro] = useState('')

  const faturamentoCentavos = fechamentos.reduce(
    (acumulado, fechamento) =>
      acumulado +
      fechamento.dinheiroCentavos +
      fechamento.pixCentavos +
      fechamento.cartaoCentavos,
    0
  )

  useEffect(() => {
    try {
      setFechamentos(carregarFechamentos())
    } catch {
      setErro('Não foi possível carregar os fechamentos.')
    }
  }, [])


  return (
    <>
      <section className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2>Fechamento do dia</h2>
          <p className="mt-1 text-sm text-muted">
            Registre os valores conferidos em Dinheiro, Pix e Cartão.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={onOpenFechamentos}
        >
          Registrar fechamento
          <Icon name="arrow" />
        </button>
      </section>

      <section className="mt-8" aria-labelledby="resumo">
        <div className="section-heading">
          <h2 id="resumo">Visão geral</h2>
          <span>Prévia dos indicadores</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: 'Faturamento registrado',
              detail: 'Todos os fechamentos de demonstração salvos',
              icon: 'fechamentos' as const,
            },
            {
              title: 'Despesas registradas',
              detail: 'Total das despesas do período',
              icon: 'despesas' as const,
            },
            {
              title: 'Faturamento − despesas',
              detail: 'Não representa lucro ou saldo de caixa',
              icon: 'dashboard' as const,
            },
          ].map((card) => (
            <article className="card" key={card.title}>
              <div className="mb-5 flex items-center justify-between gap-3">
                <h3>{card.title}</h3>
                <span className="icon-tile">
                  <Icon name={card.icon} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold">
                {card.icon === 'fechamentos'
                  ? erro
                    ? 'Indisponível'
                    : (faturamentoCentavos / 100).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })
                  : '—'}
              </p>
              <p className="mt-3 text-sm text-muted">{card.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-7 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="card">
          <h2>Últimos fechamentos</h2>

          {erro ? (
            <p role="alert" className="mt-4 text-red-700">{erro}</p>
          ) : fechamentos.length === 0 ? (
            <p className="mt-4 text-muted">Nenhum fechamento registrado.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {fechamentos.slice(0, 5).map((fechamento) => {
                const totalCentavos =
                  fechamento.dinheiroCentavos +
                  fechamento.pixCentavos +
                  fechamento.cartaoCentavos

                return (
                  <li
                    key={fechamento.data}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <span>{fechamento.data.split('-').reverse().join('/')}</span>
                    <strong>
                      {(totalCentavos / 100).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </strong>
                    <button
                      type="button"
                      className="secondary-button"
                      aria-label={`Editar fechamento de ${fechamento.data.split('-').reverse().join('/')}`}
                      onClick={() => onEditarFechamento(fechamento)}
                    >
                      Editar
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <p className="eyebrow">PASSO A PASSO</p>
          <h2 className="mt-2">O fechamento, sem complicação</h2>
          <ol className="steps">
            {[
              'Informe a data do fechamento.',
              'Registre Dinheiro, Pix e Cartão.',
              'Confira o total calculado automaticamente.',
            ].map((text, index) => (
              <li key={text}>
                <span>{index + 1}</span>
                {text}
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            Os registros de demonstração ficam salvos apenas neste navegador.
          </p>
        </section>
      </div>
    </>
  )
}
