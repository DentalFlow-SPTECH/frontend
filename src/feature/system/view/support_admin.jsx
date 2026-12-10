import { CheckCheck, Send } from 'lucide-react';
import { Badge, Button, Card, Chips, EmptyState, ErrorState, Field, Skeleton, Textarea } from '../../../component/ui/index.js';
import { relativeTime, statusMeta, supportStatuses, timeLabel } from '../../support/model/support_model.js';
import { roleLabel } from '../../auth/model/auth_model.js';
import { useSystemSupport } from '../view_model/use_system.js';
import styles from './system.module.css';

const filterLabels = { ABERTO: 'Abertos', EM_ANDAMENTO: 'Em andamento', AGUARDANDO_CLINICA: 'Aguardando a clínica', RESOLVIDO: 'Resolvidos' };

export function SupportQueue({ onChange }) {
    const vm = useSystemSupport(onChange);
    const counts = vm.queue.data?.counts ?? {};
    return <div className={styles.stack}>
        <Chips label="Situação dos pedidos" wrap value={vm.status} onChange={vm.setStatus}
            options={supportStatuses.map(status => ({ value: status, label: filterLabels[status], count: counts[status] ?? 0 }))}/>
        {vm.queue.error ? <ErrorState error={vm.queue.error} onRetry={vm.queue.reload}/> : !vm.queue.data ? <Skeleton rows={3}/>
            : !vm.items.length ? <EmptyState title={`Nenhum pedido ${filterLabels[vm.status].toLowerCase()}`}>Quando uma clínica pedir ajuda, o pedido aparece aqui.</EmptyState>
                : <div className={styles.supportSplit}>
                    <ul className={styles.tickets} aria-label={`Pedidos: ${filterLabels[vm.status]}`}>{vm.items.map(item => {
                        const meta = statusMeta(item.status);
                        return <li key={item.id}><button type="button" aria-current={item.id === vm.selected || undefined} onClick={() => vm.choose(item.id)}>
                            <span className={styles.ticketHead}><b>{item.subject}</b><Badge tone={meta.tone}>{meta.label}</Badge></span>
                            <small>{item.requesterName} · {item.clinicName} · {relativeTime(item.updatedAt)}</small>
                        </button></li>;
                    })}</ul>
                    <Ticket vm={vm}/>
                </div>}
    </div>;
}

function Ticket({ vm }) {
    const ticket = vm.detail.data;
    if (vm.detail.error)
        return <Card><ErrorState error={vm.detail.error} onRetry={vm.detail.reload}/></Card>;
    if (!ticket)
        return <Card><Skeleton rows={4}/></Card>;
    const { summary, context } = ticket;
    const meta = statusMeta(summary.status);
    const attached = [['Tela', context.screen], ['Versão do sistema', context.version], ['Navegador', context.browser], ['Último erro', context.lastError]];
    return <Card className={styles.stack} title={summary.subject} action={<Badge tone={meta.tone}>{meta.label}</Badge>}>
        <p className={styles.legend}>Aberto por <b>{summary.requesterName}</b> ({roleLabel(summary.requesterAccess).toLowerCase()}) · {summary.clinicName} · {timeLabel(summary.createdAt)}</p>
        <ol className={styles.conversation} aria-label="Conversa">
            {ticket.messages.map(message => <li key={message.id} data-team={message.fromTeam || undefined}>
                <b>{message.author}</b><p>{message.text}</p><small>{timeLabel(message.createdAt)}</small>
            </li>)}
        </ol>
        <section aria-labelledby="anexado">
            <h3 id="anexado" className={styles.subhead}>Anexado automaticamente</h3>
            <dl className={styles.context}>{attached.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Não informado'}</dd></div>)}</dl>
            <p className={styles.legend}>O pedido não leva nome, CPF nem dados de saúde de pacientes.</p>
        </section>
        <form className={styles.stack} noValidate onSubmit={event => { event.preventDefault(); vm.send(); }}>
            <Field label="Responder para a clínica" error={vm.error}>
                <Textarea rows={4} maxLength={2000} value={vm.reply} onChange={event => vm.setReply(event.target.value)}/>
            </Field>
            <div className={styles.actionsBetween}>
                <div className={styles.actions}>
                    <Button type="submit" icon={Send} busy={vm.busy === 'reply'} disabled={Boolean(vm.busy)}>Enviar resposta</Button>
                    {summary.status !== 'RESOLVIDO' && <Button variant="secondary" icon={CheckCheck} busy={vm.busy === 'resolve'} disabled={Boolean(vm.busy)}
                        onClick={vm.resolve}>Marcar como resolvido</Button>}
                </div>
                <small className={styles.legend}>A clínica vê a resposta em "Preciso de ajuda"</small>
            </div>
        </form>
    </Card>;
}
