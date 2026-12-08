import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, ButtonLink, Card, ErrorState, Skeleton } from '../../../component/ui/index.js';
import { brl, dateShort } from '../../../component/format.js';
import { claimPriority, claimRemaining, claimsLink, editableClaim, moneyOrUnknown } from '../model/insurance_claim_model.js';
import styles from './insurance_claim_overview.module.css';

function Count({ metric, single, plural, unknown = 0 }) {
    const label = metric.count === 1 ? single : plural;
    return <dd className={styles.count}>{metric.count} {label}{unknown > 0 && ` · ${unknown} com valor a confirmar`}</dd>;
}

function Priorities({ items, month, dentistId }) {
    return <>
        <h3 id="prioridades-convenio">O que resolver primeiro</h3>
        <table className={styles.table} role="table" aria-labelledby="prioridades-convenio">
            <thead role="rowgroup"><tr role="row">
                <th role="columnheader" scope="col">Procedimento</th><th role="columnheader" scope="col">Convênio</th>
                <th role="columnheader" scope="col" className={styles.money}>Valor da cobrança</th><th role="columnheader" scope="col" className={styles.money}>Valor glosado</th>
                <th role="columnheader" scope="col">Próxima ação</th>
            </tr></thead>
            <tbody role="rowgroup">
                {items.map(({ claim }) => {
                    const { details } = claim;
                    const { action, detail, tone } = claimPriority(claim);
                    const pendingSend = editableClaim(claim.status);
                    return <tr role="row" key={claim.id}>
                        <th role="rowheader" scope="row"><Link to={claimsLink(month, dentistId, '/' + claim.id)}>{details.procedure}</Link></th>
                        <td role="cell" className={styles.operator}>{details.operator}</td>
                        <td role="cell" className={styles.money}><span className={styles.mobileLabel} aria-hidden="true">{pendingSend ? 'Valor previsto' : 'Valor solicitado'}</span>
                            {moneyOrUnknown(details.amount)}<small>{pendingSend ? 'A enviar' : 'Apresentado'}</small></td>
                        <td role="cell" className={styles.money}><span className={styles.mobileLabel} aria-hidden="true">Valor glosado</span>
                            {Number(claim.denied) > 0 ? brl(claim.denied) : '—'}
                            {Number(claim.recovered) > 0 && <small>Saldo {brl(claimRemaining(claim))}</small>}</td>
                        <td role="cell" className={styles.next}><Badge tone={tone} wrap>{action}</Badge>
                            {details.deadline && <small>Prazo {dateShort(details.deadline)}</small>}{detail && <small>{detail}</small>}</td>
                    </tr>;
                })}
            </tbody>
        </table>
    </>;
}

export function InsuranceClaimOverview({ query, month, dentistId }) {
    const data = query.data;
    return <Card title={<span id="resumo-convenios">Cobranças de convênio</span>} className={styles.card}
        action={<ButtonLink to={claimsLink(month, dentistId)} icon={ArrowRight}>Revisar cobranças</ButtonLink>}>
        {query.error && <ErrorState error={query.error} onRetry={query.reload}/>}
        {query.firstLoad && <Skeleton rows={2} height={48}/>}
        {data && <>
            <dl className={styles.metrics} aria-label="Valores de convênios no mês do atendimento">
                <div className={styles.documents}><dt>Comprovantes pendentes</dt>
                    <dd className={styles.amount}>{data.totals.documents.count > 0 && data.totals.documents.count === data.totals.documentsWithoutAmount
                        ? 'Valor a confirmar' : brl(data.totals.documents.amount)}</dd>
                    <Count metric={data.totals.documents} unknown={data.totals.documentsWithoutAmount}
                        single="procedimento a enviar" plural="procedimentos a enviar"/>
                </div>
                <div className={styles.denied}><dt>Glosas em aberto</dt><dd className={styles.amount}>{brl(data.totals.openDenials.amount)}</dd>
                    <Count metric={data.totals.openDenials} single="procedimento para revisar" plural="procedimentos para revisar"/></div>
                <div><dt>Perda confirmada</dt><dd className={styles.amount}>{brl(data.totals.confirmedLoss.amount)}</dd>
                    <Count metric={data.totals.confirmedLoss} single="procedimento com glosa encerrada" plural="procedimentos com glosa encerrada"/></div>
            </dl>
            {data.priorities.length > 0 && <Priorities items={data.priorities} month={month} dentistId={dentistId}/>}
        </>}
    </Card>;
}
