import { useState } from 'react'
import Icon from '../Icon'
import type { Despesa } from '../../types/despesas'
import type { Fechamento } from '../../types/fechamentos'
import { hojeBrasil } from '../../utils/contas'
import {
  gerarCsvPeriodo,
  gerarTextoResumoWhatsapp,
  nomeArquivoCsv,
} from '../../utils/exportacaoDashboard'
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
  meiosPagamento,
  fechamentos,
  despesas,
}: AcoesExportacaoDashboardProps) {
  const [aviso, setAviso] = useState('')
  const [mostrarMais, setMostrarMais] = useState(false)
  const disponivel =
    !carregando &&
    periodoValido &&
    fechamentos !== null &&
    despesas !== null &&
    resumo.faturamentoCentavos !== null &&
    resumo.despesasCentavos !== null &&
    resumo.diferencaCentavos !== null

  function mostrarAvisoTemporario(texto: string) {
    setAviso(texto)
    window.setTimeout(() => {
      setAviso((atual) => (atual === texto ? '' : atual))
    }, 3500)
  }

  async function copiarResumo() {
    if (!disponivel || !fechamentos || !despesas) return
    const texto = gerarTextoResumoWhatsapp({
      periodo,
      resumo,
      meiosPagamento,
      quantidadeFechamentos: fechamentos.length,
      quantidadeDespesas: despesas.length,
    })
    if (!texto) return
    try {
      await navigator.clipboard.writeText(texto)
      mostrarAvisoTemporario('Resumo copiado! Agora é só colar no WhatsApp.')
    } catch {
      mostrarAvisoTemporario('Não foi possível copiar automaticamente neste navegador.')
    }
  }

  function baixarCsv() {
    if (!disponivel || !fechamentos || !despesas) return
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
    mostrarAvisoTemporario('Planilha CSV baixada.')
  }

  function imprimirPdf() {
    if (!disponivel) return
    window.print()
  }

  return (
    <div className="no-print mt-4 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="secondary-button whatsapp-button-soft"
            disabled={!disponivel}
            onClick={() => void copiarResumo()}
          >
            <Icon name="copy" />
            Copiar resumo (WhatsApp)
          </button>

          <button
            type="button"
            className="text-xs font-semibold text-muted underline-offset-2 hover:text-navy hover:underline"
            aria-expanded={mostrarMais}
            onClick={() => setMostrarMais((atual) => !atual)}
          >
            {mostrarMais ? 'Menos opções' : 'Mais opções'}
          </button>
        </div>

        {aviso && (
          <p role="status" className="text-xs font-bold text-teal-800">
            {aviso}
          </p>
        )}
      </div>

      {mostrarMais && (
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            className="secondary-button"
            disabled={!disponivel}
            onClick={baixarCsv}
          >
            <Icon name="install" />
            Baixar planilha (CSV)
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={!disponivel}
            onClick={imprimirPdf}
          >
            <Icon name="print" />
            Imprimir / Salvar PDF
          </button>
        </div>
      )}
    </div>
  )
}
