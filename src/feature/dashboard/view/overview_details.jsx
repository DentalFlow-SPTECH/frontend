import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Button, Card, ErrorState, ExternalButton, Paginated, Skeleton } from '../../../component/ui/index.js';
import { brl, dateShort, firstName, numberLabel, whatsappLink } from '../../../component/format.js';
import { useDashboardRecallViewModel } from '../view_model/use_dashboard_view_model.js';
import styles from './dashboard.module.css';

const share = (value, max) => Math.max(Number(value) / Math.max(Number(max), 1) * 100, 0) + '%';

// Barras com o nome e o número escritos ao lado: sem legenda, sem eixo.
function Bars({ rows, value, top, detail, label }) {
    const max = Math.max(...rows.map(value));
    return <ul className={styles.bars} aria-label={label}>
        {rows.map(row => <li key={row.dentistId}>
            <span className={styles.barHead}><b>{row.name}</b><span>{top(row)}</span></span>
            <span className={styles.barTrack} aria-hidden="true"><i style={{ width: share(value(row), max) }}/></span>
            {detail && <small>{detail(row)}</small>}
        </li>)}
    </ul>;
}

function visitsTitle(rows) {
    if (rows.length === 2)
        return `${firstName(rows[0].name)} atendeu ${numberLabel(rows[0].visits)} e ${firstName(rows[1].name)}, ${numberLabel(rows[1].visits)}`;
    const leader = [...rows].sort((a, b) => b.visits - a.visits)[0];
    return `${firstName(leader.name)} fez mais atendimentos: ${numberLabel(leader.visits)}`;
}

export function DentistVisits({ rows }) {
    const ordered = [...rows].sort((a, b) => b.visits - a.visits);
    if (ordered.length < 2)
        return null;
    return <Card title={visitsTitle(ordered)} className={styles.card}>
        <Bars rows={ordered} value={row => row.visits} label="Atendimentos por dentista"
            top={row => `${numberLabel(row.visits)} ${row.visits === 1 ? 'atendimento' : 'atendimentos'} · ${numberLabel(row.noShows)} ${row.noShows === 1 ? 'falta' : 'faltas'}`}/>
    </Card>;
}

export function DentistMoney({ rows }) {
    if (rows.length < 2)
        return null;
    const leader = rows[0];
    return <Card title={`${firstName(leader.name)} trouxe ${Math.round(Number(leader.share))}% do faturamento`} className={styles.card}>
        <Bars rows={rows} value={row => row.gross} label="Faturamento por dentista" top={row => <strong>{brl(row.gross)}</strong>}
            detail={row => `${numberLabel(row.visits)} ${row.visits === 1 ? 'atendimento' : 'atendimentos'} · média de ${brl(row.averageTicket)} cada`}/>
    </Card>;
}

export function ProcedureTable({ rows }) {
    const [showAll, setShowAll] = useState(false);
    const shown = showAll ? rows : rows.slice(0, 5);
    const title = rows.length ? `${rows[0].name} foi o que mais trouxe dinheiro` : 'O que mais trouxe dinheiro';
    return <Card title={<span id="resultados-procedimentos">{title}</span>} className={styles.card} action={rows.length > 5 && <Button
        className={styles.action} variant="ghost" aria-controls="tabela-procedimentos" aria-expanded={showAll}
        onClick={() => setShowAll(value => !value)}>{showAll ? 'Ver menos' : 'Ver todos'}</Button>}>
        {shown.length ? <div id="tabela-procedimentos" className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="resultados-procedimentos">
            <table className={styles.table}>
                <thead><tr><th scope="col">Procedimento</th><th scope="col">Feitos</th><th scope="col">Trouxe</th></tr></thead>
                <tbody>{shown.map(row => <tr key={row.procedureId ?? 'sem-procedimento'}>
                    <th scope="row">{row.name}</th><td>{numberLabel(row.count)}</td><td><strong>{brl(row.gross)}</strong></td>
                </tr>)}</tbody>
            </table>
        </div> : <p className={styles.what}>Nenhum procedimento lançado neste período.</p>}
    </Card>;
}

function RecallRows({ patients }) {
    return <ul className={styles.rows}>{patients.map(patient => {
        const whatsapp = whatsappLink(patient.phone);
        return <li className={styles.actionRow} key={patient.patientId}>
            <Avatar name={patient.name}/>
            <span className={styles.rowText}><Link to={'/pacientes/' + patient.patientId}>{patient.name}</Link>
                <small>{['Último atendimento em ' + dateShort(patient.lastVisit), patient.procedure].filter(Boolean).join(' · ')}</small></span>
            {whatsapp ? <ExternalButton href={whatsapp} variant="whatsapp" icon={MessageCircle} className={styles.action}
                aria-label={'WhatsApp de ' + patient.name}>WhatsApp</ExternalButton> : <small className={styles.what}>Sem telefone</small>}
        </li>;
    })}</ul>;
}

// Lista paginada de quem está há mais de seis meses sem atendimento e sem consulta marcada.
export function RecallList() {
    const vm = useDashboardRecallViewModel();
    if (vm.error)
        return <ErrorState error={vm.error} onRetry={vm.reload}/>;
    if (vm.loading)
        return <Skeleton rows={4} height={56}/>;
    if (!vm.patients.length)
        return <p className={styles.what}>Nenhum paciente para chamar de volta.</p>;
    return <>
        <p className={styles.what}>Há mais de seis meses sem atendimento e sem consulta marcada.</p>
        <Paginated pager={vm.pager} noun="pacientes para retorno"><RecallRows patients={vm.patients}/></Paginated>
    </>;
}
