import { useState } from 'react'
import Icon from '../Icon'
import type { Despesa } from '../../types/despesas'
import type { Fechamento } from '../../types/fechamentos'
import { hojeBrasil } from '../../utils/contas'
import { gerarCsvPeriodo, nomeArquivoCsv } from '../../utils/exportacaoDashboard'
import type { Periodo } from '../../utils/periodo'
import type { ResumoDashboard, ResumoMeiosPagamento } from '../../utils/resumoDashboard'

type AcoesExportacaoDashboardProps = {
  periodo: Periodo
  periodoValido: boolean
  carregando: boolean
  resumo: ResumoDashboard
  meiosPagamento: ResumoMeiosPagamento | null
  fechamentos: Fechamento[] | null
  despesas: Despesa[] | null
}

export default function AcoesExportacaoDashboard({
  periodo,
  periodoValido,
  carregando,
  resumo,
  fechamentos,
  despesas,
}: AcoesExportacaoDashboardProps) {
  const [aviso, setAviso] = useState('')
  const [mostrarOpcoes, setMostrarOpcoes] = useState(false)
  const disponivel =
    !carregando &&
    periodoValido &&
    fechamentos !== null &&
    despesas !== null &&
    resumo.faturamentoCentavos !== null &&
    resumo.despesasCentavos !== null &&
    resumo.diferencaCentavos !== null

  if (!disponivel) return null

  function baixarCsv() {
    if (!fechamentos || !despesas) return
    const conteudo = gerarCsvPeriodo({ periodo, resumo, fechamentos, despesas })
    if (!conteudo) return
    const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = nomeArquivoCsv(periodo, hojeBrasil())
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setAviso('Planilha CSV baixada.')
    window.setTimeout(() => setAviso(''), 3000)
  }

  return (
    <div className="no-print -mx-5 border-t border-slate-100 bg-white px-5 py-3.5 text-center sm:-mx-9 sm:px-9 lg:mx-0 lg:mt-4 lg:rounded-2xl lg:border lg:border-slate-200/90 lg:text-left">
      <button
        type="button"
        className="text-xs font-semibold text-slate-500 underline-offset-2 hover:text-navy hover:underline"
        aria-expanded={mostrarOpcoes}
        onClick={() => setMostrarOpcoes((atual) => !atual)}
      >
        {mostrarOpcoes ? 'Ocultar opções de exportação' : 'Exportar planilha (CSV) ou imprimir PDF'}
      </button>

      {mostrarOpcoes && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
          <button type="button" className="secondary-button" onClick={baixarCsv}>
            <Icon name="install" className="h-4 w-4" />
            Baixar planilha (CSV)
          </button>
          <button type="button" className="secondary-button" onClick={() => window.print()}>
            <Icon name="print" className="h-4 w-4" />
            Imprimir / Salvar PDF
          </button>
        </div>
      )}

      {aviso && (
        <p role="status" className="mt-2 text-xs font-bold text-teal-800">
          {aviso}
        </p>
      )}
    </div>
  )
}
