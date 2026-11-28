import { useFiltroSessao } from '../../hooks/SessaoNavegacao'
import type { ContaPagar } from '../../types/contas'
import { hojeBrasil, situacaoConta } from '../../utils/contas'
import { moeda, somarCentavos } from '../../utils/financeiro'
import { filtrarPeriodo, periodoValido } from '../../utils/periodo'
import type { AcaoConta } from './DialogoAcaoConta'
import ItemConta from './ItemConta'

type HistoricoContasProps = {
  contas: ContaPagar[]
  mapaPerfis?: Record<string, string>
  onEditar: (conta: ContaPagar) => void
  onAcao: (acao: AcaoConta) => void
}

export default function HistoricoContas({ contas, mapaPerfis = {}, onEditar, onAcao }: HistoricoContasProps) {
  const [inicio, setInicio] = useFiltroSessao('contas.inicio', '')
  const [fim, setFim] = useFiltroSessao('contas.fim', '')
  const [situacao, setSituacao] = useFiltroSessao('contas.situacao', 'todas')
  const periodo = { inicio, fim }
  const valido = periodoValido(periodo)
  const hoje = hojeBrasil()
  const filtradas = filtrarPeriodo(contas.map((conta) => ({ ...conta, data: conta.vencimento })), periodo)
    .filter((conta) => situacao === 'todas' || (situacao === 'abertas' ? !conta.pagamento : situacaoConta(conta, hoje) === situacao))
  const total = somarCentavos(filtradas.map((conta) => conta.valorCentavos))

  return (
    <section className="card mt-5" aria-labelledby="historico-contas">
      <h2 id="historico-contas">Contas registradas</h2>
      <p className="mt-2 text-sm text-muted">Filtre pelo vencimento. Contas vencidas estão em aberto; vencimento hoje ainda não é atraso.</p>
      <div className="mt-4 grid items-end gap-3 sm:grid-cols-2">
        <label>Vencimento de<input id="contas-inicio" type="date" className="form-input" value={inicio}
          onChange={(event) => setInicio(event.target.value)} /></label>
        <label>Até<input id="contas-fim" type="date" className="form-input" value={fim}
          onChange={(event) => setFim(event.target.value)} /></label>
        <label>Situação<select id="contas-situacao" className="form-input" value={situacao}
          onChange={(event) => setSituacao(event.target.value)}>
          <option value="todas">Todas</option><option value="abertas">Em aberto</option>
          <option value="vencida">Vencidas</option><option value="paga">Pagas</option>
        </select></label>
        <button type="button" className="secondary-button" onClick={() => { setInicio(''); setFim(''); setSituacao('todas') }}>Limpar filtros</button>
      </div>
      {!valido ? <p role="alert" className="mt-4 text-red-700">Informe um período válido, com início anterior ou igual ao fim.</p> : (
        <>
          <p role="status" className="mt-5 text-sm">Contas encontradas: {filtradas.length} · Total da lista: {total === null ? 'Limite excedido' : moeda(total)}</p>
          <p className="mt-1 text-xs text-muted">O total da lista inclui as situações selecionadas; não representa apenas valores em aberto.</p>
          {total === null && <p role="alert" className="mt-3 text-red-700">Selecione um período menor para consultar o total.</p>}
          {filtradas.length === 0 ? <p className="mt-4 text-muted">{contas.length === 0 ? 'Nenhuma conta registrada. Comece pelo formulário acima.' : 'Nenhuma conta para estes filtros.'}</p> : (
            <ul className="mt-4 divide-y divide-slate-200">
              {filtradas.map((conta) => (
                <ItemConta key={conta.id} conta={conta} hoje={hoje} mapaPerfis={mapaPerfis} onEditar={onEditar} onAcao={onAcao} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
