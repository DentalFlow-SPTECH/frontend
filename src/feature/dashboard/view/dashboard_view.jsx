import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, ButtonLink, Chips, ErrorState, PageHeader, Skeleton } from '../../../component/ui/index.js';
import { monthName, numberLabel } from '../../../component/format.js';
import { clinicSummary, countChange } from '../model/dashboard_model.js';
import { useDashboardViewModel } from '../view_model/use_dashboard_view_model.js';
import { HeatMap } from './charts.jsx';
import { DentistVisits } from './overview_details.jsx';
import styles from './dashboard.module.css';

// Cabeçalho comum ao Painel e ao Financeiro: mês e filtro por dentista.
export function DashboardFrame({ vm, children }) {
    return <>
        <PageHeader title={vm.title} subtitle={vm.subtitle} actions={<div className={styles.month} role="group" aria-label="Período">
            <Button icon={ChevronLeft} variant="secondary" onClick={vm.previous} disabled={!vm.canGoPrevious}>Mês anterior</Button>
            <span aria-live="polite">{vm.periodLabel}</span>
            <Button icon={ChevronRight} variant="secondary" onClick={vm.next} disabled={!vm.canGoNext}>Próximo mês</Button>
        </div>}/>
        {vm.lookupError
            ? <Alert title="Não foi possível carregar o filtro de dentistas" action={<Button variant="secondary" onClick={vm.reloadDentists}>Tentar de novo</Button>}/>
            : <div className={styles.filters}><Chips label="Filtrar por dentista" options={vm.dentistOptions} value={vm.dentistId} onChange={vm.setDentist} wrap/></div>}
        {vm.error && <ErrorState error={vm.error} onRetry={vm.reload}/>}
        {vm.loading && !vm.overview && <Skeleton rows={3} height={110}/>}
        {vm.overview && <div className={styles.content} aria-busy={vm.loading}>{children}</div>}
    </>;
}

export function NoData({ vm, children }) {
    const { lastMonth } = vm;
    return <Alert title={`Nada lançado em ${monthName(vm.overview.month)}`} action={lastMonth
        ? <Button onClick={() => vm.jumpToMonth(lastMonth)} className={styles.action} variant="secondary">Ver {monthName(lastMonth.month)} de {lastMonth.year}</Button>
        : vm.canSeeMaps && <ButtonLink to="/mapa" className={styles.action} variant="secondary">Abrir mapa do dia</ButtonLink>}>{children}</Alert>;
}

function Numbers({ overview }) {
    const { patients, lost, previous, recall } = overview;
    const missed = lost.noShows + lost.cancellations;
    const recurring = patients.recurring ?? patients.attended - patients.newPatients;
    const items = [
        { label: 'Pacientes atendidos', value: numberLabel(patients.attended), change: countChange(patients.attended, previous.patients?.attended, overview),
            what: `${numberLabel(patients.newPatients)} ${patients.newPatients === 1 ? 'paciente novo' : 'pacientes novos'} e ${numberLabel(recurring)} que já ${recurring === 1 ? 'era' : 'eram'} da clínica.` },
        { label: 'Faltas e desmarcações', value: numberLabel(missed),
            change: countChange(missed, previous.lost?.noShows == null ? null : previous.lost.noShows + previous.lost.cancellations, overview, true),
            what: missed ? [lost.noShows && `${numberLabel(lost.noShows)} ${lost.noShows === 1 ? 'faltou' : 'faltaram'} sem avisar`,
                lost.cancellations && `${numberLabel(lost.cancellations)} ${lost.cancellations === 1 ? 'desmarcou' : 'desmarcaram'}`].filter(Boolean).join(' e ') + '.' : 'Ninguém faltou nem desmarcou.' },
        { label: 'Sem voltar há 6 meses', value: numberLabel(recall.total), change: null,
            what: recall.total ? <>Sem nada marcado. <Link to="/hoje">A lista com WhatsApp fica no Início.</Link></> : 'Todos os pacientes voltaram ou têm consulta marcada.' },
    ];
    return <dl className={styles.numbers} aria-label={'Números de ' + monthName(overview.month)}>
        {items.map(item => <div key={item.label} className={styles.number}>
            <dt>{item.label}</dt>
            <dd className={styles.big}>{item.value}</dd>
            {item.change && <dd className={styles.tag} data-tone={item.change.tone}>{item.change.text}</dd>}
            <dd className={styles.what}>{item.what}</dd>
        </div>)}
    </dl>;
}

export function DashboardPage() {
    const vm = useDashboardViewModel('painel');
    const overview = vm.overview;
    const summary = overview && clinicSummary(overview, vm.dentistName);
    const empty = overview && overview.patients.attended === 0 && !overview.lost.noShows && !overview.lost.cancellations;
    return <DashboardFrame vm={vm}>
        {overview && (empty
            ? <NoData vm={vm}>Os números aparecem depois que as consultas do mês são atendidas.</NoData>
            : <>
                <section className={styles.lead} aria-labelledby="resumo-mes">
                    <h2 id="resumo-mes">{summary.opening} <b>{summary.patients}</b>{summary.comparison}.
                        {summary.lost && <> As faltas e desmarcações deixaram <b className={styles.loss}>{summary.lost}</b> sem entrar.</>}</h2>
                </section>
                <Numbers overview={overview}/>
                <div className={styles.wide}>
                    {vm.heat && <HeatMap heat={vm.heat} month={overview.month}/>}
                    {!vm.dentistId && <DentistVisits rows={overview.dentists}/>}
                </div>
            </>)}
    </DashboardFrame>;
}
