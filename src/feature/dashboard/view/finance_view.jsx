import { Link } from 'react-router-dom';
import { Card } from '../../../component/ui/index.js';
import { brl, monthName } from '../../../component/format.js';
import { financeSummary, moneyStatement } from '../model/dashboard_model.js';
import { claimsLink } from '../../insurance_claim/model/insurance_claim_model.js';
import { useDashboardViewModel } from '../view_model/use_dashboard_view_model.js';
import { DashboardFrame, NoData } from './dashboard_view.jsx';
import { MoneyStatement, MonthlyTrend } from './charts.jsx';
import { DentistMoney, ProcedureTable } from './overview_details.jsx';
import styles from './dashboard.module.css';

function ClaimsLine({ vm }) {
    const totals = vm.claims.data?.totals;
    const denied = totals?.openDenials?.count ?? 0;
    const documents = totals?.documents?.count ?? 0;
    if (!vm.canSeeClaims || (!denied && !documents))
        return null;
    const parts = [denied && `${brl(totals.openDenials.amount)} ${denied === 1 ? 'recusados em 1 cobrança' : `recusados em ${denied} cobranças`}`,
        documents && `${documents} ${documents === 1 ? 'comprovante' : 'comprovantes'} para enviar`].filter(Boolean);
    return <div className={styles.claims}>
        <span><b>Convênios</b><small>{parts.join(' · ')}</small></span>
        <Link to={claimsLink(vm.selectedMonth, vm.dentistId)}>Ver convênios</Link>
    </div>;
}

export function FinancePage() {
    const vm = useDashboardViewModel('financeiro');
    const overview = vm.overview;
    const summary = overview && financeSummary(overview, vm.dentistName);
    return <DashboardFrame vm={vm}>
        {overview && (!summary
            ? <NoData vm={vm}>O que entrou e o que sobrou aparecem depois que os mapas do dia de {monthName(overview.month)} são lançados.</NoData>
            : <>
                <section className={styles.lead} aria-labelledby="resumo-financeiro">
                    <h2 id="resumo-financeiro">{summary.opening} <b>{summary.gross}</b>{summary.owner}
                        {summary.left && <> e sobraram <b>{summary.left}</b>{vm.dentistId ? '' : ' para a clínica'}</>}.</h2>
                    {summary.change && <p className={styles.tag} data-tone={summary.change.tone}>{summary.change.text}</p>}
                    {summary.forecast && <p className={styles.what}>{summary.forecast}</p>}
                </section>
                <div className={styles.wide}>
                    <Card title={<span id="para-onde">Para onde foi o dinheiro de {monthName(overview.month)}</span>} className={styles.card}>
                        <MoneyStatement statement={moneyStatement(overview)}/>
                    </Card>
                    <div className={styles.stack}>
                        {!vm.dentistId && <DentistMoney rows={overview.dentists}/>}
                        <ClaimsLine vm={vm}/>
                    </div>
                </div>
                <div className={styles.wide}>
                    <MonthlyTrend overview={overview}/>
                    <ProcedureTable key={vm.periodLabel + vm.dentistId} rows={overview.procedures}/>
                </div>
            </>)}
    </DashboardFrame>;
}
