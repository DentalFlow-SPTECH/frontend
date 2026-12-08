import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Button, Card, ErrorState, ExternalButton, Paginated, Skeleton } from '../../../component/ui/index.js';
import { brl, dateShort, firstName, numberLabel, percent, whatsappLink } from '../../../component/format.js';
import { paymentLabels } from '../../daily_map/model/daily_map_model.js';
import { useDashboardRecallViewModel } from '../view_model/use_dashboard_view_model.js';
import styles from './dashboard.module.css';

export function DentistTable({ rows }) {
    const leader = rows[0];
    const topTicket = leader && rows.every(row => Number(row.averageTicket) <= Number(leader.averageTicket));
    const title = rows.length > 1 && Number(leader.share) > 0
        ? firstName(leader.name) + ' responde por ' + percent(leader.share) + ' do faturamento' + (topTicket ? ' e tem o maior ticket' : '')
        : 'Faturamento por dentista';
    return <Card title={<span id="resultados-dentistas">{title}</span>} className={styles.card}>
        {leader ? <div className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="resultados-dentistas">
            <table className={styles.table}>
                <thead><tr><th scope="col">Dentista</th><th scope="col">Faturou</th><th scope="col">Atend.</th><th scope="col">Ticket</th><th scope="col">Faltas</th></tr></thead>
                <tbody>{rows.map(row => <tr key={row.dentistId}>
                    <th scope="row"><span className={styles.person}><Avatar name={row.name} size="xs"/>{row.name}</span></th>
                    <td><strong>{brl(row.gross)}</strong></td><td>{numberLabel(row.visits)}</td><td>{brl(row.averageTicket)}</td><td>{numberLabel(row.noShows)}</td>
                </tr>)}</tbody>
            </table>
        </div> : <p className={styles.note}>Nenhum atendimento lançado neste período.</p>}
    </Card>;
}

export function ProcedureTable({ rows }) {
    const [showAll, setShowAll] = useState(false);
    const shown = showAll ? rows : rows.slice(0, 5);
    return <Card title={<span id="resultados-procedimentos">O que mais faturou</span>} className={styles.card} action={rows.length > 5 && <Button
        className={styles.action} variant="ghost" aria-controls="tabela-procedimentos" aria-expanded={showAll}
        onClick={() => setShowAll(value => !value)}>{showAll ? 'Ver menos' : 'Ver todos'}</Button>}>
        {shown.length ? <div id="tabela-procedimentos" className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="resultados-procedimentos">
            <table className={styles.table}>
                <thead><tr><th scope="col">Procedimento</th><th scope="col">Feitos</th><th scope="col">Faturou</th><th scope="col">Do total</th></tr></thead>
                <tbody>{shown.map(row => <tr key={row.procedureId ?? 'sem-procedimento'}>
                    <th scope="row">{row.name}</th><td>{numberLabel(row.count)}</td><td><strong>{brl(row.gross)}</strong></td><td>{percent(row.share)}</td>
                </tr>)}</tbody>
            </table>
        </div> : <p className={styles.note}>Nenhum procedimento lançado neste período.</p>}
    </Card>;
}

export function PaymentBreakdown({ rows, fee }) {
    return <Card title="Como os pacientes pagaram" className={styles.card}>
        {rows.length ? <>
            <div className={styles.paymentBar} aria-hidden="true">
                {rows.map(row => <i key={row.code} data-payment={row.code} style={{ flexGrow: Math.max(Number(row.share), 0) }}/>)}
            </div>
            <ul className={styles.payments}>
                {rows.map(row => <li key={row.code}><i data-payment={row.code} aria-hidden="true"/><span>{paymentLabels[row.code] ?? row.code}</span>
                    <strong>{brl(row.value)}</strong><small>{percent(row.share)}</small></li>)}
            </ul>
            <p className={styles.note}>Taxas de cartão de <strong>{brl(fee)}</strong> no período.</p>
        </> : <p className={styles.note}>Nenhum pagamento lançado neste período.</p>}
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
                        aria-label={'WhatsApp de ' + patient.name}>WhatsApp</ExternalButton> : <small className={styles.note}>Sem telefone</small>}
                </li>;
            })}</ul>;
}

function ExpandedRecall() {
    const vm = useDashboardRecallViewModel();
    if (vm.error)
        return <ErrorState error={vm.error} onRetry={vm.reload}/>;
    if (vm.loading)
        return <Skeleton rows={4} height={56}/>;
    if (!vm.patients.length)
        return <p className={styles.note}>Nenhum paciente nesta página. {vm.pager.page > 1 && <Button variant="ghost" onClick={() => vm.pager.setPage(1)}>Voltar à primeira página</Button>}</p>;
    return <Paginated pager={vm.pager} noun="pacientes para retorno"><RecallRows patients={vm.patients}/></Paginated>;
}

export function RecallList({ recall }) {
    const [expanded, setExpanded] = useState(false);
    return <Card title="Pacientes para chamar de volta" className={styles.card}
        action={recall.total > recall.patients.length && <Button className={styles.action} variant="ghost" aria-controls="pacientes-retorno"
            aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>{expanded ? 'Ver menos' : 'Ver os ' + numberLabel(recall.total)}</Button>}>
        <div id="pacientes-retorno">
            {expanded ? <ExpandedRecall/> : recall.patients.length
                ? <RecallRows patients={recall.patients}/> : <p className={styles.note}>Nenhum paciente para chamar de volta.</p>}
        </div>
        {!!recall.total && <p className={styles.note}>Há mais de seis meses sem atendimento e sem consulta marcada.</p>}
    </Card>;
}
