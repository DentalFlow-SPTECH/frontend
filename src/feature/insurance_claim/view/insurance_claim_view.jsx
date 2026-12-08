import { Link } from 'react-router-dom';
import { ArrowRight, Check, CircleAlert, Clock, FileText, Pencil, Plus, Receipt, Search } from 'lucide-react';
import {
    Alert, Badge, Button, ButtonLink, Card, Combobox, EmptyState, ErrorState, Field, FormGrid,
    FormPage, Input, ListHeader, PageHeader, Paginated, Panel, Skeleton, Textarea,
} from '../../../component/ui/index.js';
import { brl, dateLong, dateShort, isoDate } from '../../../component/format.js';
import {
    claimActions, claimRemaining, claimStatus, eventLabels, moneyOrUnknown, visitLabel,
} from '../model/insurance_claim_model.js';
import {
    useInsuranceClaimFormViewModel, useInsuranceClaimViewModel, useInsuranceClaimsViewModel,
} from '../view_model/use_insurance_claim_view_models.js';
import styles from './insurance_claim.module.css';

const badgeIcons = { danger: CircleAlert, warning: Clock, info: FileText, success: Check };

function ClaimBadge({ claim }) {
    const { label, tone } = claimStatus(claim);
    return <Badge tone={tone} icon={badgeIcons[tone]} wrap>{label}</Badge>;
}

export function InsuranceClaimsPage() {
    const vm = useInsuranceClaimsViewModel();
    return <>
        <PageHeader title="Cobranças de convênio" subtitle="Comprovantes, retornos e glosas por procedimento"
            actions={vm.canCreate && <ButtonLink to={vm.newLink} icon={Plus}>Nova cobrança</ButtonLink>}/>
        <div className={styles.toolbar}>
            <Field label="Mês do atendimento"><Input type="month" value={vm.month} min="2000-01" onChange={event => vm.setMonth(event.target.value)}/></Field>
            {vm.dentistId && <Button variant="secondary" onClick={vm.clearDentist}>Ver toda a clínica</Button>}
        </div>
        {vm.error && !vm.data ? <ErrorState error={vm.error} onRetry={vm.reload}/>
            : vm.firstLoad ? <Skeleton rows={5}/>
            : !vm.total ? <EmptyState icon={Receipt} title="Nenhuma cobrança registrada neste mês">Os lançamentos de convênio aparecem aqui conforme são registrados.</EmptyState>
            : <Card padded={false} className={styles.listCard}><Paginated pager={vm.columns.pager} noun="cobranças">
                <ListHeader className={styles.listGrid} columns={['Procedimento', 'Convênio', { label: 'Valor da cobrança', end: true }, 'Situação', '']}
                    filters={vm.columns.controls}/>
                {vm.columns.pager.total === 0
                    ? <EmptyState icon={Search} title="Nenhuma cobrança encontrada" action={<Button variant="secondary" onClick={vm.columns.clear}>Limpar filtros de coluna</Button>}/>
                    : <ul className={styles.list}>{vm.columns.pager.items.map(({ claim, visit }) => <li key={claim.id}>
                        <Link to={vm.itemLink(claim.id)} className={styles.listGrid + ' ' + styles.listRow}>
                            <span><strong>{claim.details.procedure}</strong><small>{dateShort(visit.date)} · {visit.dentistName}</small></span>
                            <span><span className="sr-only">Convênio </span>{claim.details.operator}{claim.details.guide && <small>Guia {claim.details.guide}</small>}</span>
                            <span className={styles.listMoney}><span className={styles.mobileLabel}>Valor da cobrança</span><strong>{moneyOrUnknown(claim.details.amount)}</strong></span>
                            <span><ClaimBadge claim={claim}/></span>
                            <ArrowRight aria-hidden="true" className={styles.arrow}/>
                        </Link>
                    </li>)}</ul>}
            </Paginated></Card>}
    </>;
}

export function InsuranceClaimFormPage() {
    const vm = useInsuranceClaimFormViewModel();
    const title = vm.editing ? 'Editar cobrança' : 'Nova cobrança';
    const back = { to: vm.backLink, label: vm.editing ? 'Cobrança' : 'Convênios' };
    if (vm.blocked)
        return <><PageHeader title={title} back={back}/><EmptyState icon={Receipt} title="Cobrança já enviada"
            action={<ButtonLink to={vm.backLink}>Abrir cobrança</ButtonLink>}>Registre os retornos e as próximas ações no histórico.</EmptyState></>;
    const input = (field, props) => <Input value={vm.form[field]} onChange={event => vm.change(field, event.target.value)} {...props}/>;
    return <FormPage title={title} back={back} vm={vm} submitLabel={vm.editing ? 'Salvar alterações' : 'Registrar cobrança'}>
        {!vm.editing && <Card title="Atendimento">
            <FormGrid>
                {!vm.mapId && <Field label="Mês do atendimento"><Input type="month" min="2000-01" value={vm.month} onChange={event => vm.setMonth(event.target.value)}/></Field>}
                <Field label="Atendimento de convênio" error={vm.errors.visit} className="full" hint="Escolha um atendimento de um mapa fechado.">
                    <Combobox options={vm.options} value={vm.visitId} onChange={vm.chooseVisit} placeholder="Buscar procedimento ou data"
                        disabled={vm.eligible.firstLoad} emptyText="Sem atendimentos disponíveis neste mês"/>
                </Field>
            </FormGrid>
            {vm.eligible.error && <ErrorState error={vm.eligible.error} onRetry={vm.eligible.reload}/>}
            {vm.eligible.status === 'ready' && vm.options.length === 0 && <p className={styles.muted}>Os atendimentos disponíveis aparecem após o fechamento do mapa.</p>}
        </Card>}
        {vm.editing && vm.visit && <Card title="Atendimento"><p>{visitLabel(vm.visit)} · {vm.visit.dentistName}</p></Card>}
        {vm.form && <Card title="Dados da cobrança"><FormGrid>
            {vm.visit && !vm.visit.procedure && <Field label="Procedimento realizado" error={vm.errors.procedure} className="full">
                {input('procedure', { maxLength: 100 })}
            </Field>}
            <Field label="Convênio" error={vm.errors.operator} className="full">{input('operator', { maxLength: 100 })}</Field>
            <Field label="Número da guia" optional>{input('guide', { maxLength: 60 })}</Field>
            <Field label="Valor da cobrança" optional error={vm.errors.amount}
                hint={vm.visit?.mapValue > 0 ? 'Valor de referência no mapa ' + brl(vm.visit.mapValue) + '.' : undefined}>
                {input('amount', { inputMode: 'decimal', placeholder: '0,00' })}
            </Field>
            <Field label="Prazo" optional>{input('deadline', { type: 'date' })}</Field>
            <Field label="Comprovantes pendentes" optional className="full" hint="Informe o que falta para enviar a cobrança.">
                <Textarea rows={3} maxLength={400} value={vm.form.missingDocuments}
                    onChange={event => vm.change('missingDocuments', event.target.value)} placeholder="Foto clínica, radiografia ou outro comprovante"/>
            </Field>
        </FormGrid></Card>}
    </FormPage>;
}

export function InsuranceClaimPage() {
    const vm = useInsuranceClaimViewModel();
    const back = { to: vm.backLink, label: 'Convênios' };
    if (vm.error && !vm.item)
        return <><PageHeader title="Cobrança de convênio" back={back}/><ErrorState error={vm.error} onRetry={vm.reload}/></>;
    if (!vm.item)
        return <><PageHeader title="Cobrança de convênio" back={back}/><Skeleton rows={4}/></>;
    const { claim, visit } = vm.item;
    const { details } = claim;
    const hasDenial = Number(claim.denied) > 0;
    return <>
        <PageHeader title={details.procedure} back={back} subtitle={details.operator + ' · ' + dateLong(visit.date)}
            actions={vm.canEdit && <ButtonLink to={vm.editLink} icon={Pencil} variant="secondary">Editar cobrança</ButtonLink>}/>
        <div className={styles.detail}>
            <Card title="Cobrança" action={<ClaimBadge claim={claim}/>}>
                <dl className={styles.details}>
                    <div><dt>Convênio</dt><dd>{details.operator}</dd></div>
                    <div><dt>Guia</dt><dd>{details.guide ?? 'A informar'}</dd></div>
                    <div><dt>Valor da cobrança</dt><dd>{moneyOrUnknown(details.amount)}</dd></div>
                    <div><dt>Dentista</dt><dd>{visit.dentistName}</dd></div>
                    {details.deadline && <div><dt>Prazo</dt><dd>{dateShort(details.deadline)}</dd></div>}
                    {hasDenial && <>
                        <div><dt>Valor glosado</dt><dd>{brl(claim.denied)}</dd></div>
                        <div><dt>Valor recuperado</dt><dd>{brl(claim.recovered)}</dd></div>
                        <div><dt>{claim.status === 'ENCERRADA' ? 'Perda confirmada' : 'Saldo glosado'}</dt><dd>{brl(claimRemaining(claim))}</dd></div>
                    </>}
                </dl>
                {details.missingDocuments && <Alert tone="warning" title="Comprovantes pendentes">{details.missingDocuments}</Alert>}
                {claim.denialReason && <Alert tone="info" title="Motivo informado pelo convênio">{claim.denialReason}</Alert>}
                {vm.actions.includes('ENVIAR') && !vm.canSend && <Alert tone="info">Preencha o número da guia e o valor para registrar o envio.</Alert>}
                {!!vm.actions.length && <div className={styles.actions}>
                    {vm.actions.map((action, index) => <Button key={action}
                        variant={claimActions[action].danger ? 'danger' : index === 0 ? 'primary' : 'secondary'}
                        disabled={vm.busy || action === 'ENVIAR' && !vm.canSend} onClick={() => vm.choose(action)}>{claimActions[action].label}</Button>)}
                </div>}
            </Card>
            <Card title="Histórico da cobrança">
                <Paginated pager={vm.history} noun="registros"><ol className={styles.history}>
                    {vm.history.items.map((event, index) => <li key={event.recordedAt + ':' + index}>
                        <div><strong>{eventLabels[event.action] ?? event.action}</strong><small>{dateShort(event.date)} · {event.actor}</small>
                            {event.note && <p>{event.note}</p>}
                        </div>
                        {event.amount != null && <span>{brl(event.amount)}</span>}
                    </li>)}
                </ol></Paginated>
            </Card>
        </div>
        <ClaimEventPanel vm={vm}/>
    </>;
}

function ClaimEventPanel({ vm }) {
    const action = claimActions[vm.activeAction];
    const form = vm.eventForm;
    if (!action || !form)
        return null;
    const change = field => event => vm.change(field, event.target.value);
    return <Panel open onOpenChange={open => { if (!open) vm.choose(null); }}
        title={action.label} description="Registre o que aconteceu com esta cobrança."
        footer={<Button form="claim-event" type="submit" busy={vm.busy} variant={action.danger ? 'danger' : 'primary'}>{action.danger ? 'Confirmar encerramento' : 'Salvar no histórico'}</Button>}>
        <form id="claim-event" className={styles.eventForm} noValidate onSubmit={event => { event.preventDefault(); vm.submitEvent(); }}>
            {vm.failure && <Alert tone="danger">{vm.failure}</Alert>}
            {action.danger && <Alert tone="warning">O saldo de {brl(claimRemaining(vm.claim))} será registrado como perda confirmada.</Alert>}
            {vm.activeAction === 'ENVIAR' && <p className={styles.muted}>Registre aqui o envio que você realizou ao convênio.</p>}
            <Field label="Data" error={vm.errors.date}><Input type="date" min={vm.item.visit.date} max={isoDate(new Date())} value={form.date} onChange={change('date')}/></Field>
            {action.amount && <Field label={action.amount} error={vm.errors.amount}>
                <Input inputMode="decimal" placeholder="0,00" value={form.amount} onChange={change('amount')}/>
            </Field>}
            <Field label={action.note ?? 'Observação ou protocolo'} optional={!action.requiredNote} error={vm.errors.note}>
                <Textarea rows={3} maxLength={400} value={form.note} onChange={change('note')}/>
            </Field>
        </form>
    </Panel>;
}
