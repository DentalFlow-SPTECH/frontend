import { CalendarClock, ChevronLeft, ChevronRight, ClipboardList, Package, Receipt } from 'lucide-react';
import { Alert, Button, ButtonLink, Card, Chips, ErrorState, PageHeader, Skeleton } from '../../../component/ui/index.js';
import { brl, moneyShort, monthName, numberLabel } from '../../../component/format.js';
import { comparisonText } from '../model/dashboard_model.js';
import { useDashboardViewModel } from '../view_model/use_dashboard_view_model.js';
import { OverviewTrend } from './charts.jsx';
import { DentistTable, PaymentBreakdown, ProcedureTable, RecallList } from './overview_details.jsx';
import { InsuranceClaimOverview } from '../../insurance_claim/view/insurance_claim_overview.jsx';
import styles from './dashboard.module.css';

const pendingIcons = { maps: ClipboardList, appointments: CalendarClock, stock: Package, vouchers: Receipt };
const cap = text => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);

function MonthlyForecast({ overview, lastMonth, jumpToMonth, canSeeMaps }) {
    const { current, forecast, previous, status } = overview;
    const month = monthName(overview.month);
    if (!current.workedDays)
        return <Alert title="Sem mapas do dia neste período" action={lastMonth
            ? <Button onClick={() => jumpToMonth(lastMonth)} className={styles.action} variant="secondary">Ver {monthName(lastMonth.month)} de {lastMonth.year}</Button>
            : canSeeMaps && <ButtonLink to="/mapa" className={styles.action} variant="secondary">Abrir mapa do dia</ButtonLink>}>
            O faturamento e o resultado aparecem após o lançamento dos mapas.
        </Alert>;

    if (!forecast)
        return <section className={styles.hero} aria-label="Faturamento do período">
            <div><h2>{cap(month)} {status === 'CLOSED' ? 'fechou em' : 'tem'} <strong>{moneyShort(current.gross)}</strong></h2>
                <p>Faturamento registrado em {numberLabel(current.workedDays)} {current.workedDays === 1 ? 'dia' : 'dias'} de atendimento.</p></div>
        </section>;

    const priorChange = comparisonText(forecast.projectedGross, previous.gross, monthName(previous.month));
    const scale = Math.max(Number(current.gross), Number(forecast.projectedGross), Number(previous.gross), 1);
    const width = value => (Math.max(Number(value), 0) / scale * 100) + '%';
    return <section className={styles.hero} aria-label="Previsão do mês">
        <div>
            <span className={styles.eyebrow}>Previsão do mês</span>
            <h2>{cap(month)} deve fechar em <strong>{moneyShort(forecast.projectedGross)}</strong>{priorChange && <span data-direction={priorChange.direction}>, {priorChange.text.toLocaleLowerCase('pt-BR')}</span>}.</h2>
            <p>Até agora entraram {brl(current.gross)} em {numberLabel(current.workedDays)} {current.workedDays === 1 ? 'dia' : 'dias'}, uma média de {brl(forecast.averagePerDay)} por dia de atendimento.</p>
        </div>
        <div className={styles.pace}>
            <b>Ritmo do mês</b>
            <div className={styles.paceTrack} aria-hidden="true">
                <span className={styles.paceProjected} style={{ width: width(forecast.projectedGross) }}/>
                <span className={styles.paceDone} style={{ width: width(current.gross) }}/>
                {previous.gross != null && <span className={styles.paceMark} style={{ left: width(previous.gross) }}/>}
            </div>
            <dl className={styles.paceLegend}>
                <div><dt>Faturado</dt><dd>{moneyShort(current.gross)}</dd></div>
                <div><dt>Previsão</dt><dd>{moneyShort(forecast.projectedGross)}</dd></div>
                {previous.gross != null && <div><dt>{cap(monthName(previous.month))}</dt><dd>{moneyShort(previous.gross)}</dd></div>}
            </dl>
        </div>
    </section>;
}

function Indicators({ overview }) {
    const { current, previous, previousYear, lost, patients, dentistId } = overview;
    const priorMonth = monthName(previous.month);
    const annual = previousYear ? monthName(previousYear.month) + ' de ' + previousYear.year : null;
    const gross = current.workedDays ? current.gross : null;
    const missed = numberLabel(lost.noShows) + (lost.noShows === 1 ? ' falta' : ' faltas');
    const cancelled = numberLabel(lost.cancellations) + (lost.cancellations === 1 ? ' cancelamento' : ' cancelamentos');
    const newPatients = patients.newPatients === 0 ? 'Nenhum paciente novo'
        : numberLabel(patients.newPatients) + (patients.newPatients === 1 ? ' novo' : ' novos');
    const examples = [
        { label: 'Faturamento', value: gross == null ? 'Sem dados' : brl(gross), change: comparisonText(gross, previous.gross, priorMonth),
            annual: annual && comparisonText(gross, previousYear.gross, annual) },
        { label: 'Resultado real', value: current.realResult == null ? 'Sem dados' : brl(current.realResult),
            change: comparisonText(current.realResult, previous.realResult, priorMonth),
            annual: annual && comparisonText(current.realResult, previousYear.realResult, annual),
            detail: dentistId ? 'Custo de material disponível para a clínica toda.'
                : current.materialCost != null && current.workedDays ? 'Já desconta ' + brl(current.materialCost) + ' em material.' : null },
        { label: 'Perdido com faltas', value: brl(lost.value), change: comparisonText(lost.value, previous.lost?.value, priorMonth),
            detail: missed + ' · ' + cancelled, tone: 'warning' },
        { label: 'Pacientes atendidos', value: numberLabel(patients.attended), change: comparisonText(patients.attended, previous.patients?.attended, priorMonth),
            detail: newPatients + ' · ' + numberLabel(patients.recurring ?? (patients.attended - patients.newPatients)) + ' recorrentes' },
    ];
    return <dl className={styles.indicators} aria-label={'Indicadores de ' + monthName(overview.month)}>
        {examples.map(({ label, value, detail, change, annual: yearly, tone }) => <div className={styles.indicator} key={label} data-tone={tone}>
            <dt>{label}</dt><dd className={styles.indicatorValue}>{value}</dd>
            {change && <dd className={styles.delta} data-direction={tone === 'warning' ? undefined : change.direction}>{change.text}</dd>}
            {yearly && <dd className={styles.note}>{yearly.text}</dd>}
            {detail && <dd className={styles.note}>{detail}</dd>}
        </div>)}
    </dl>;
}

function PendingActions({ items, backupFailed }) {
    return <Card title="Precisa da sua atenção" className={styles.card}>
        {backupFailed && <Alert tone="warning" title="Cópia de segurança pendente">A cópia de ontem não foi concluída. Avise a equipe técnica.</Alert>}
        {items.length ? <ul className={styles.rows}>{items.map(item => {
            const Icon = pendingIcons[item.type];
            return <li key={item.type} className={styles.actionRow}>
                <span className={styles.pendingIcon} data-kind={item.type}><Icon aria-hidden="true" size={20}/></span>
                <span className={styles.rowText}><strong>{item.title}</strong>{item.detail && <small>{item.detail}</small>}</span>
                <ButtonLink to={item.to} className={styles.action} variant="secondary">{item.action}</ButtonLink>
            </li>;
        })}</ul> : !backupFailed && <p className={styles.note}>Nenhuma pendência para resolver.</p>}
    </Card>;
}

export function DashboardPage() {
    const vm = useDashboardViewModel();
    return <>
        <PageHeader title={vm.title} subtitle={vm.subtitle} actions={<div className={styles.month} role="group" aria-label="Período do Painel">
            <Button icon={ChevronLeft} variant="secondary" onClick={vm.previous} disabled={!vm.canGoPrevious}>Mês anterior</Button>
            <span aria-live="polite">{vm.periodLabel}</span>
            <Button icon={ChevronRight} variant="secondary" onClick={vm.next} disabled={!vm.canGoNext}>Próximo mês</Button>
        </div>}/>
        {vm.lookupError
            ? <Alert title="Não foi possível carregar o filtro de dentistas" action={<Button variant="secondary" onClick={vm.reloadDentists}>Tentar de novo</Button>}/>
            : <div className={styles.filters}><Chips label="Filtrar por dentista" options={vm.dentistOptions} value={vm.dentistId} onChange={vm.setDentist} wrap/></div>}
        {vm.error && <ErrorState error={vm.error} onRetry={vm.reload}/>}
        {vm.loading && !vm.overview && <Skeleton rows={3} height={110}/>}
        {vm.overview && <div className={styles.content} aria-busy={vm.loading}>
            {(!vm.canSeeClaims || vm.overview.status !== 'CLOSED' || !vm.overview.current.workedDays) &&
                <MonthlyForecast overview={vm.overview} lastMonth={vm.lastMonth} jumpToMonth={vm.jumpToMonth} canSeeMaps={vm.canSeeMaps}/>}
            <Indicators overview={vm.overview}/>
            {vm.canSeeClaims && <InsuranceClaimOverview query={vm.claims} month={vm.selectedMonth} dentistId={vm.dentistId}/>}
            <div className={styles.primaryGrid}>
                <OverviewTrend overview={vm.overview}/>
                <PendingActions items={vm.pending} backupFailed={vm.backupFailed}/>
            </div>
            <div className={styles.evenGrid}>
                <DentistTable rows={vm.overview.dentists}/>
                <ProcedureTable key={vm.periodLabel + vm.dentistId} rows={vm.overview.procedures}/>
                <PaymentBreakdown rows={vm.overview.payments} fee={vm.overview.cardFees}/>
                <RecallList recall={vm.overview.recall}/>
            </div>
        </div>}
    </>;
}
