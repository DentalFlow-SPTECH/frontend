import { ArrowLeft, Check, TriangleAlert } from 'lucide-react';
import { Badge, Button, ErrorState, Field, Panel, Skeleton, Textarea } from '../../../component/ui/index.js';
import { useHelp } from '../view_model/help_provider.jsx';
import { relativeTime, statusMeta, timeLabel } from '../model/support_model.js';
import styles from './support.module.css';

export function HelpPanel() {
    const { panel } = useHelp();
    if (!panel)
        return null;
    return <Panel open={panel.open} onOpenChange={panel.setOpen} title="Preciso de ajuda" keepOnFocusOutside
        description="Conte o que aconteceu. A equipe Dental Flow responde por aqui.">
        {panel.ticketId ? <TicketView panel={panel}/> : <NewRequest panel={panel}/>}
    </Panel>;
}

function NewRequest({ panel }) {
    const items = panel.mine.data?.items ?? [];
    const attached = ['Tela em que você está', 'Versão do sistema e navegador', 'O último erro que apareceu, se houver'];
    return <div className={styles.sheet}>
        <p className={styles.muted}>Conte o que aconteceu. A equipe Dental Flow responde por aqui e você recebe um aviso no Início.</p>
        <form className={styles.sheet} noValidate onSubmit={event => { event.preventDefault(); panel.send(panel.context); }}>
            <Field label="O que aconteceu?" error={panel.error}>
                <Textarea rows={5} maxLength={2000} value={panel.text} onChange={event => panel.setText(event.target.value)}/>
            </Field>
            <p className={styles.note}><TriangleAlert aria-hidden="true"/>Não escreva nome, CPF ou dados de saúde de pacientes.</p>
            <div>
                <h3 className={styles.subhead}>Vamos anexar sozinhos</h3>
                <ul className={styles.attached}>{attached.map(item => <li key={item}><Check aria-hidden="true"/>{item}</li>)}</ul>
            </div>
            <Button type="submit" busy={panel.busy} block>Enviar pedido</Button>
        </form>
        <section aria-labelledby="meus-pedidos">
            <h3 id="meus-pedidos" className={styles.subhead}>Meus pedidos</h3>
            {panel.mine.error ? <ErrorState error={panel.mine.error} onRetry={panel.mine.reload}/> : panel.mine.firstLoad ? <Skeleton rows={2}/>
                : items.length ? <ul className={styles.mine}>{items.map(item => {
                    const meta = statusMeta(item.status, 'clinic');
                    return <li key={item.id}><button type="button" onClick={() => panel.show(item.id)}>
                        <b>{item.subject}</b>
                        <span className={styles.line}><Badge tone={meta.tone}>{meta.label}</Badge>
                            <small>{item.unread ? 'resposta nova' : `atualizado ${relativeTime(item.updatedAt)}`}</small></span>
                    </button></li>;
                })}</ul> : <p className={styles.muted}>Você ainda não abriu pedidos.</p>}
        </section>
    </div>;
}

function TicketView({ panel }) {
    const ticket = panel.detail.data;
    if (panel.detail.error)
        return <ErrorState error={panel.detail.error} onRetry={panel.detail.reload}/>;
    if (!ticket)
        return <Skeleton rows={3}/>;
    const meta = statusMeta(ticket.summary.status, 'clinic');
    return <div className={styles.sheet}>
        <Button variant="ghost" icon={ArrowLeft} onClick={panel.back} className={styles.back}>Meus pedidos</Button>
        <div className={styles.line}><h3 className={styles.ticketTitle}>{ticket.summary.subject}</h3><Badge tone={meta.tone}>{meta.label}</Badge></div>
        <ol className={styles.messages} aria-label="Conversa">
            {ticket.messages.map(message => <li key={message.id} data-team={message.fromTeam || undefined}>
                <b>{message.fromTeam ? 'Equipe Dental Flow' : 'Você'}</b>
                <p>{message.text}</p>
                <small>{timeLabel(message.createdAt)}</small>
            </li>)}
        </ol>
        <form className={styles.sheet} noValidate onSubmit={event => { event.preventDefault(); panel.answer(); }}>
            <Field label={ticket.summary.status === 'RESOLVIDO' ? 'Ainda precisa de ajuda? Escreva aqui' : 'Responder'} error={panel.error}>
                <Textarea rows={3} maxLength={2000} value={panel.reply} onChange={event => panel.setReply(event.target.value)}/>
            </Field>
            <Button type="submit" busy={panel.busy} block>Enviar resposta</Button>
        </form>
    </div>;
}
