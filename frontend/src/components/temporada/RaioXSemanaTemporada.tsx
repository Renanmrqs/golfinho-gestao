import { moeda } from '../../utils/financeiro'
import type { MediaDiaSemana } from '../../utils/temporada'

type RaioXSemanaTemporadaProps = {
  itens: MediaDiaSemana[]
}

export default function RaioXSemanaTemporada({ itens }: RaioXSemanaTemporadaProps) {
  if (itens.length === 0) return null
  const maiorMedia = Math.max(
    ...itens.map((item) => Math.max(item.mediaAtualCentavos, item.mediaAnteriorCentavos)),
    1,
  )

  return (
    <section className="card min-w-0">
      <h3 className="text-sm font-extrabold text-slate-900">Força por dia da semana (média)</h3>
      <p className="mt-0.5 text-xs text-muted">Onde a peixaria mais fatura neste recorte</p>
      <div className="mt-3.5 space-y-3 text-xs">
        {itens.map((item) => {
          const valorDestaque =
            item.mediaAtualCentavos > 0 ? item.mediaAtualCentavos : item.mediaAnteriorCentavos
          const largura = Math.max(6, Math.round((valorDestaque / maiorMedia) * 100))
          const ehFds = item.diaSemana === 0 || item.diaSemana === 6
          return (
            <div key={item.diaSemana}>
              <div className="flex items-center justify-between gap-2 font-semibold text-slate-700">
                <span>
                  {item.rotulo}
                  {item.mediaAtualCentavos === 0 && (
                    <span className="ml-1 text-slate-400">(ref. anterior)</span>
                  )}
                </span>
                <span className="tabular">
                  {moeda(valorDestaque)}
                  {item.variacaoPct !== null && (
                    <span
                      className={`ml-1.5 font-bold ${
                        item.variacaoPct >= 0 ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      ({item.variacaoPct >= 0 ? '+' : ''}
                      {Math.round(item.variacaoPct)}%)
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div
                  className={`h-2 rounded-full ${
                    item.mediaAtualCentavos === 0
                      ? 'bg-slate-300'
                      : ehFds
                        ? 'bg-teal-600'
                        : 'bg-[#0e3252]'
                  }`}
                  style={{ width: `${largura}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
