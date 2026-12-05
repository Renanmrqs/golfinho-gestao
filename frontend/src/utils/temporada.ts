import type { Fechamento } from '../types/fechamentos'
import { moeda } from './financeiro'

export type RecorteTemporada = 'dez' | 'temporada' | 'jan' | 'fev' | 'mar'

export type BarraComparativa = {
  rotulo: string
  atualCentavos: number
  anteriorCentavos: number
}

export type MediaDiaSemana = {
  diaSemana: number
  rotulo: string
  mediaAtualCentavos: number
  mediaAnteriorCentavos: number
  diasAtual: number
  diasAnterior: number
  variacaoPct: number | null
}

export type ComparativoFimDeSemana = {
  mediaFdsAtual: number
  mediaFdsAnterior: number
  diasFdsAtual: number
  mediaUteisAtual: number
  mediaUteisAnterior: number
  diasUteisAtual: number
}

export type ResumoTemporada = {
  recorte: RecorteTemporada
  titulo: string
  subtitulo: string
  emAndamento: boolean
  aguardando: boolean
  totalAtualCentavos: number
  diasAtual: number
  totalAnteriorJustoCentavos: number
  diasAnteriorJusto: number
  variacaoJustaPct: number | null
  metaAnteriorFechadoCentavos: number
  diasAnteriorFechado: number
  progressoMetaPct: number | null
  mediaDiariaAtualCentavos: number | null
  mediaDiariaAnteriorCentavos: number | null
  projecaoCentavos: number | null
  projecaoVariacaoPct: number | null
  tituloGrafico: string
  barras: BarraComparativa[]
  porDiaSemana: MediaDiaSemana[]
  fimDeSemana: ComparativoFimDeSemana
  insightsAutomaticos: string[]
  notasPeriodoAtual: { data: string; totalCentavos: number; observacao: string }[]
}

const NOMES_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function totalFechamento(item: Pick<Fechamento, 'dinheiroCentavos' | 'pixCentavos' | 'cartaoCentavos'>): number {
  return item.dinheiroCentavos + item.pixCentavos + item.cartaoCentavos
}

function diaSemanaUtc(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay()
}

function ultimoDiaMes(ano: number, mes: number): string {
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  return `${ano}-${String(mes).padStart(2, '0')}-${String(ultimo).padStart(2, '0')}`
}

function subtrairUmAno(iso: string): string {
  const [anoStr, mesStr, diaStr] = iso.split('-')
  const anoAnt = Number(anoStr) - 1
  const mes = Number(mesStr)
  const maxDia = new Date(Date.UTC(anoAnt, mes, 0)).getUTCDate()
  const dia = Math.min(Number(diaStr), maxDia)
  return `${anoAnt}-${mesStr}-${String(dia).padStart(2, '0')}`
}

export function anoBaseTemporada(hojeIso: string): number {
  const [anoStr, mesStr] = hojeIso.split('-')
  const ano = Number(anoStr)
  const mes = Number(mesStr)
  return mes === 12 ? ano : ano - 1
}

function limitesRecorte(recorte: RecorteTemporada, anoBase: number) {
  const anoSeguinte = anoBase + 1
  const anoAntBase = anoBase - 1
  const anoAntSeguinte = anoBase
  const curtoSeg = String(anoSeguinte).slice(-2)
  const curtoAntSeg = String(anoAntSeguinte).slice(-2)

  if (recorte === 'temporada') {
    return {
      titulo: `Temporada ${anoBase}/${curtoSeg} vs ${anoAntBase}/${curtoAntSeg}`,
      inicioAtual: `${anoBase}-12-01`,
      fimAtual: ultimoDiaMes(anoSeguinte, 3),
      inicioAnterior: `${anoAntBase}-12-01`,
      fimAnterior: ultimoDiaMes(anoAntSeguinte, 3),
    }
  }
  const mapaMes: Record<Exclude<RecorteTemporada, 'temporada'>, { mes: number; nome: string; anoAt: number; anoAn: number }> = {
    dez: { mes: 12, nome: 'Dezembro', anoAt: anoBase, anoAn: anoAntBase },
    jan: { mes: 1, nome: 'Janeiro', anoAt: anoSeguinte, anoAn: anoAntSeguinte },
    fev: { mes: 2, nome: 'Fevereiro', anoAt: anoSeguinte, anoAn: anoAntSeguinte },
    mar: { mes: 3, nome: 'Março', anoAt: anoSeguinte, anoAn: anoAntSeguinte },
  }
  const cfg = mapaMes[recorte]
  const m = String(cfg.mes).padStart(2, '0')
  return {
    titulo: `${cfg.nome} ${cfg.anoAt} vs ${cfg.anoAn}`,
    inicioAtual: `${cfg.anoAt}-${m}-01`,
    fimAtual: ultimoDiaMes(cfg.anoAt, cfg.mes),
    inicioAnterior: `${cfg.anoAn}-${m}-01`,
    fimAnterior: ultimoDiaMes(cfg.anoAn, cfg.mes),
  }
}

function variacaoSegura(atual: number, anterior: number): number | null {
  if (anterior <= 0) return null
  return Math.round(((atual - anterior) / anterior) * 1000) / 10
}

function formatarDataCurta(iso: string): string {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}

function montarBarras(
  recorte: RecorteTemporada,
  atuais: Fechamento[],
  anterioresFechados: Fechamento[],
  anoBase: number,
): { tituloGrafico: string; barras: BarraComparativa[] } {
  if (recorte === 'temporada') {
    const meses = [
      { chaveAt: `${anoBase}-12`, chaveAn: `${anoBase - 1}-12`, rotulo: 'Dez' },
      { chaveAt: `${anoBase + 1}-01`, chaveAn: `${anoBase}-01`, rotulo: 'Jan' },
      { chaveAt: `${anoBase + 1}-02`, chaveAn: `${anoBase}-02`, rotulo: 'Fev' },
      { chaveAt: `${anoBase + 1}-03`, chaveAn: `${anoBase}-03`, rotulo: 'Mar' },
    ]
    return {
      tituloGrafico: 'Mês a mês na Temporada (Dez–Mar)',
      barras: meses.map((m) => ({
        rotulo: m.rotulo,
        atualCentavos: atuais
          .filter((f) => f.data.startsWith(m.chaveAt))
          .reduce((acc, f) => acc + totalFechamento(f), 0),
        anteriorCentavos: anterioresFechados
          .filter((f) => f.data.startsWith(m.chaveAn))
          .reduce((acc, f) => acc + totalFechamento(f), 0),
      })),
    }
  }

  if (atuais.length > 0 && atuais.length <= 10) {
    const ordenados = [...atuais].sort((a, b) => a.data.localeCompare(b.data))
    const mapaAnterior = new Map(anterioresFechados.map((f) => [f.data.slice(5), totalFechamento(f)]))
    return {
      tituloGrafico: 'Dia a dia: atual vs ano anterior',
      barras: ordenados.map((f) => ({
        rotulo: formatarDataCurta(f.data),
        atualCentavos: totalFechamento(f),
        anteriorCentavos: mapaAnterior.get(f.data.slice(5)) ?? 0,
      })),
    }
  }

  const faixas = [
    { rotulo: 'Sem 1', min: 1, max: 7 },
    { rotulo: 'Sem 2', min: 8, max: 14 },
    { rotulo: 'Sem 3', min: 15, max: 21 },
    { rotulo: 'Sem 4', min: 22, max: 31 },
  ]
  const somarFaixa = (lista: Fechamento[], min: number, max: number) =>
    lista
      .filter((f) => {
        const dia = Number(f.data.slice(8, 10))
        return dia >= min && dia <= max
      })
      .reduce((acc, f) => acc + totalFechamento(f), 0)

  return {
    tituloGrafico: 'Por semana do mês: atual vs ano anterior',
    barras: faixas.map((fx) => ({
      rotulo: fx.rotulo,
      atualCentavos: somarFaixa(atuais, fx.min, fx.max),
      anteriorCentavos: somarFaixa(anterioresFechados, fx.min, fx.max),
    })),
  }
}

export function resumirRecorteTemporada(
  fechamentos: readonly Fechamento[],
  recorte: RecorteTemporada,
  hojeIso: string,
): ResumoTemporada {
  const anoBase = anoBaseTemporada(hojeIso)
  const { titulo, inicioAtual, fimAtual, inicioAnterior, fimAnterior } = limitesRecorte(recorte, anoBase)

  const aguardando = hojeIso < inicioAtual
  const emAndamento = hojeIso >= inicioAtual && hojeIso <= fimAtual
  const limiteSuperiorAtual = emAndamento ? hojeIso : fimAtual
  const atuais = fechamentos.filter((f) => f.data >= inicioAtual && f.data <= limiteSuperiorAtual)

  const temFechamentoHoje = emAndamento && atuais.some((f) => f.data === hojeIso)
  const ultimaDataFechada =
    atuais.length > 0 ? atuais.reduce((max, f) => (f.data > max ? f.data : max), atuais[0].data) : null

  const corteAtual = emAndamento
    ? temFechamentoHoje
      ? hojeIso
      : ultimaDataFechada ?? hojeIso
    : fimAtual
  const corteAnterior = emAndamento ? subtrairUmAno(corteAtual) : fimAnterior

  const anterioresJustos = fechamentos.filter((f) => f.data >= inicioAnterior && f.data <= corteAnterior)
  const anterioresFechados = fechamentos.filter((f) => f.data >= inicioAnterior && f.data <= fimAnterior)

  const totalAtualCentavos = atuais.reduce((acc, f) => acc + totalFechamento(f), 0)
  const totalAnteriorJustoCentavos = anterioresJustos.reduce((acc, f) => acc + totalFechamento(f), 0)
  const metaAnteriorFechadoCentavos = anterioresFechados.reduce((acc, f) => acc + totalFechamento(f), 0)

  const variacaoJustaPct = aguardando ? null : variacaoSegura(totalAtualCentavos, totalAnteriorJustoCentavos)
  const progressoMetaPct =
    metaAnteriorFechadoCentavos > 0
      ? Math.min(999, Math.round((totalAtualCentavos / metaAnteriorFechadoCentavos) * 100))
      : null

  const mediaDiariaAtualCentavos =
    atuais.length > 0 ? Math.round(totalAtualCentavos / atuais.length) : null
  const mediaDiariaAnteriorCentavos =
    anterioresJustos.length > 0 ? Math.round(totalAnteriorJustoCentavos / anterioresJustos.length) : null

  const diasBaseProjecao =
    anterioresFechados.length >= 5 ? anterioresFechados.length : recorte === 'temporada' ? 100 : 25
  const projecaoCentavos =
    emAndamento && atuais.length >= 3 && mediaDiariaAtualCentavos !== null
      ? mediaDiariaAtualCentavos * diasBaseProjecao
      : null
  const projecaoVariacaoPct =
    projecaoCentavos !== null ? variacaoSegura(projecaoCentavos, metaAnteriorFechadoCentavos) : null

  const sufixoHojeAberto = emAndamento && !temFechamentoHoje && atuais.length > 0
    ? ' · hoje ainda em aberto'
    : ''
  const subtitulo = aguardando
    ? 'Período ainda não iniciado (referência do ano anterior)'
    : emAndamento
      ? `Comparação justa: ${formatarDataCurta(inicioAtual)} a ${formatarDataCurta(corteAtual)} (${atuais.length} ${atuais.length === 1 ? 'dia fechado' : 'dias fechados'}${sufixoHojeAberto})`
      : `Período encerrado (${atuais.length} ${atuais.length === 1 ? 'dia' : 'dias'} vs ${anterioresFechados.length} no ano anterior)`

  const { tituloGrafico, barras } = montarBarras(recorte, atuais, anterioresFechados, anoBase)

  // Raio-X por dia da semana e Fins de semana vs Dias úteis
  const porDiaSemana: MediaDiaSemana[] = [6, 0, 5, 4, 3, 2, 1]
    .map((dow) => {
      const listaAt = atuais.filter((f) => diaSemanaUtc(f.data) === dow)
      const listaAn = anterioresFechados.filter((f) => diaSemanaUtc(f.data) === dow)
      const mediaAt =
        listaAt.length > 0 ? Math.round(listaAt.reduce((a, f) => a + totalFechamento(f), 0) / listaAt.length) : 0
      const mediaAn =
        listaAn.length > 0 ? Math.round(listaAn.reduce((a, f) => a + totalFechamento(f), 0) / listaAn.length) : 0
      return {
        diaSemana: dow,
        rotulo: NOMES_SEMANA[dow],
        mediaAtualCentavos: mediaAt,
        mediaAnteriorCentavos: mediaAn,
        diasAtual: listaAt.length,
        diasAnterior: listaAn.length,
        variacaoPct: mediaAt > 0 ? variacaoSegura(mediaAt, mediaAn) : null,
      }
    })
    .filter((item) => item.diasAtual > 0 || item.diasAnterior > 0)

  const ehFds = (iso: string) => {
    const d = diaSemanaUtc(iso)
    return d === 0 || d === 6
  }
  const fdsAt = atuais.filter((f) => ehFds(f.data))
  const fdsAn = anterioresFechados.filter((f) => ehFds(f.data))
  const uteisAt = atuais.filter((f) => !ehFds(f.data))
  const uteisAn = anterioresFechados.filter((f) => !ehFds(f.data))
  const mediaLista = (lista: Fechamento[]) =>
    lista.length > 0 ? Math.round(lista.reduce((a, f) => a + totalFechamento(f), 0) / lista.length) : 0

  const fimDeSemana: ComparativoFimDeSemana = {
    mediaFdsAtual: mediaLista(fdsAt),
    mediaFdsAnterior: mediaLista(fdsAn),
    diasFdsAtual: fdsAt.length,
    mediaUteisAtual: mediaLista(uteisAt),
    mediaUteisAnterior: mediaLista(uteisAn),
    diasUteisAtual: uteisAt.length,
  }

  // Insights automáticos exatos (sem alucinação)
  const insightsAutomaticos: string[] = []
  const mapaAnteriorPorMesDia = new Map(
    anterioresFechados.map((f) => [f.data.slice(5), totalFechamento(f)]),
  )
  let diasAcima = 0
  let diasComparados = 0
  for (const f of atuais) {
    const ant = mapaAnteriorPorMesDia.get(f.data.slice(5))
    if (ant !== undefined && ant > 0) {
      diasComparados++
      if (totalFechamento(f) >= ant) diasAcima++
    }
  }
  if (diasComparados > 0) {
    insightsAutomaticos.push(
      `${diasAcima} de ${diasComparados} ${diasComparados === 1 ? 'dia comparado vendeu' : 'dias comparados venderam'} igual ou acima da mesma data no ano anterior.`,
    )
  }
  if (atuais.length > 0) {
    const melhor = [...atuais].sort((a, b) => totalFechamento(b) - totalFechamento(a))[0]
    const dow = NOMES_SEMANA[diaSemanaUtc(melhor.data)]
    insightsAutomaticos.push(
      `Melhor dia no período: ${dow} ${formatarDataCurta(melhor.data)} com ${moeda(totalFechamento(melhor))}.`,
    )
  }
  const notasPeriodoAtual = atuais
    .filter((f) => Boolean(f.observacao?.trim()))
    .map((f) => ({
      data: f.data,
      totalCentavos: totalFechamento(f),
      observacao: f.observacao!.trim(),
    }))
  const diasChuva = notasPeriodoAtual.filter((n) => /chuv/i.test(n.observacao)).length
  if (diasChuva > 0) {
    insightsAutomaticos.push(
      `${diasChuva} ${diasChuva === 1 ? 'dia teve' : 'dias tiveram'} chuva anotada no período — útil para descontar efeito do clima.`,
    )
  } else if (mediaDiariaAtualCentavos !== null && mediaDiariaAnteriorCentavos !== null) {
    const diff = mediaDiariaAtualCentavos - mediaDiariaAnteriorCentavos
    insightsAutomaticos.push(
      `Média por dia aberto está ${diff >= 0 ? `+${moeda(diff)}` : moeda(diff)} em relação ao mesmo trecho do ano passado.`,
    )
  }
  if (insightsAutomaticos.length === 0) {
    insightsAutomaticos.push(
      'Assim que os primeiros fechamentos deste período forem lançados, o resumo comparativo aparece aqui.',
    )
  }

  return {
    recorte,
    titulo,
    subtitulo,
    emAndamento,
    aguardando,
    totalAtualCentavos,
    diasAtual: atuais.length,
    totalAnteriorJustoCentavos,
    diasAnteriorJusto: anterioresJustos.length,
    variacaoJustaPct,
    metaAnteriorFechadoCentavos,
    diasAnteriorFechado: anterioresFechados.length,
    progressoMetaPct,
    mediaDiariaAtualCentavos,
    mediaDiariaAnteriorCentavos,
    projecaoCentavos,
    projecaoVariacaoPct,
    tituloGrafico,
    barras,
    porDiaSemana,
    fimDeSemana,
    insightsAutomaticos,
    notasPeriodoAtual,
  }
}
