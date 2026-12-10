import { CircleCheck, Download, FlaskConical, OctagonAlert, RotateCcw, TriangleAlert } from 'lucide-react';
import { Alert, Button, Card, ConfirmDialog, ErrorState, Field, Input, Select, Skeleton } from '../../../component/ui/index.js';
import { backupKinds, dayLabel, historyRows, lastCopy, lastRehearsal, rehearsalPlan, scheduleProblem, weekdayOptions } from '../model/backup_model.js';
import { useSystemBackups } from '../view_model/use_system.js';
import { bytes, dateTime, Rows, saveFile } from './system_parts.jsx';
import styles from './system.module.css';

export function BackupsSection() {
    const vm = useSystemBackups();
    if (vm.backups.error && !vm.data)
        return <ErrorState error={vm.backups.error} onRetry={vm.backups.reload}/>;
    if (!vm.data)
        return <Skeleton rows={4}/>;
    const { items, events } = vm.data;
    const copy = lastCopy(items, events);
    const rehearsal = lastRehearsal(events);
    return <div className={styles.stack}>
        {vm.restoring && <Alert title="Restauração solicitada">O sistema pausa os atendimentos enquanto a cópia é aplicada. Ao concluir, as sessões são encerradas.</Alert>}
        {vm.status === 'SUCCEEDED' && <Alert tone="success" title="Restauração concluída"/>}
        {vm.status === 'FAILED' && <Alert tone="danger" title="A restauração falhou">Consulte o histórico e os registros do serviço de cópias.</Alert>}
        <div className={styles.backupStats}>
            <Status tone={copy ? 'ok' : 'warn'} label="Última cópia" value={copy ? dayLabel(copy.createdAt) : 'Nenhuma ainda'}
                hint={copy ? [backupKinds[copy.kind], bytes(copy.bytes), copy.seconds != null && `levou ${copy.seconds} s`].filter(Boolean).join(' · ')
                    : `A primeira cópia sai hoje às ${vm.data.schedule.dailyTime}.`}/>
            <Status tone={vm.rehearsing ? 'info' : !rehearsal ? 'warn' : rehearsal.ok ? 'ok' : 'bad'} label="Último ensaio de restauração"
                value={vm.rehearsing ? 'Em andamento' : rehearsal ? (rehearsal.ok ? dayLabel(rehearsal.at) : `Falhou ${dayLabel(rehearsal.at).toLowerCase()}`) : 'Ainda não feito'}
                hint={vm.rehearsing ? 'A cópia mais nova está sendo restaurada num banco separado.'
                    : rehearsal ? (rehearsal.ok ? `A cópia foi restaurada num banco separado e conferida: ${rehearsal.detail}.` : `Motivo: ${rehearsal.detail}.`)
                        : `O próximo ensaio roda ${rehearsalPlan(vm.data.schedule).toLowerCase()}. Você também pode ensaiar agora.`}/>
            <Status tone="warn" label="Cópia fora deste servidor" value="Não configurada" hint="Se o disco do servidor falhar, as cópias vão junto. Baixe uma cópia de vez em quando e guarde em outro lugar."/>
        </div>
        <div className={styles.backupSplit}>
            <Card title="Quando fazer as cópias e o ensaio">
                {vm.values && <form className={styles.stack} noValidate onSubmit={event => { event.preventDefault(); vm.save(scheduleProblem); }}>
                    <div className={styles.formGrid}>
                        <Field label="Horário da cópia diária" hint="Horário de Brasília. Escolha um horário sem atendimento.">
                            <Input type="time" required value={vm.values.dailyTime} onChange={event => vm.change('dailyTime', event.target.value)}/>
                        </Field>
                        <Field label="Guardar cópias diárias" hint="De 3 a 30.">
                            <Input type="number" inputMode="numeric" min={3} max={30} required value={vm.values.keepDaily} onChange={event => vm.change('keepDaily', event.target.value)}/>
                        </Field>
                        <Field label="Guardar cópias semanais" hint="A cópia de domingo vira semanal. Até 12.">
                            <Input type="number" inputMode="numeric" min={0} max={12} required value={vm.values.keepWeekly} onChange={event => vm.change('keepWeekly', event.target.value)}/>
                        </Field>
                        <Field label="Dia do ensaio"><Select value={vm.values.rehearsalDay} onChange={event => vm.change('rehearsalDay', Number(event.target.value))}>
                            {weekdayOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </Select></Field>
                        <Field label="Horário do ensaio" hint="Depois da cópia diária."><Input type="time" required value={vm.values.rehearsalTime} onChange={event => vm.change('rehearsalTime', event.target.value)}/></Field>
                    </div>
                    <p className={styles.legend}>O ensaio restaura a cópia mais nova num banco separado e confere cada tabela. O banco da clínica não é tocado.</p>
                    {vm.formError && <Alert tone="danger" title={vm.formError}/>}
                    <div className={styles.actionsBetween}>
                        <Button type="submit" busy={vm.saving}>Salvar</Button>
                        <Button variant="secondary" icon={FlaskConical} busy={vm.requesting} disabled={vm.rehearsing || !items.length} onClick={vm.rehearse}>Ensaiar agora</Button>
                    </div>
                </form>}
            </Card>
            <Card title="Histórico" action={<small className={styles.legend}>{bytes(vm.data.freeBytes)} livres no armazenamento</small>}>
                {vm.error && !vm.chosen && <ErrorState error={vm.error}/>}
                <Rows columns={['Quando', 'Tipo', 'Resultado', 'Tamanho', 'Ações']} empty="Nenhuma cópia ou ensaio registrado ainda."
                    rows={historyRows(items, events).map(row => ({ key: row.key, cells: [dateTime(row.at), row.kind,
                        <span key="result" className={row.ok ? styles.ok : styles.bad}>{row.result}</span>, row.bytes != null ? bytes(row.bytes) : '—',
                        row.backup ? <span key="actions" className={styles.rowActions}>
                            <Button variant="ghost" icon={Download} onClick={() => vm.download(row.backup, saveFile)} aria-label={`Baixar cópia de ${dateTime(row.at)}`}>Baixar</Button>
                            <Button variant="ghost" icon={RotateCcw} disabled={vm.restoring} onClick={() => vm.choose(row.backup)} aria-label={`Restaurar cópia de ${dateTime(row.at)}`}>Restaurar</Button>
                        </span> : '—'] }))}/>
            </Card>
        </div>
        <ConfirmDialog open={Boolean(vm.chosen)} title="Restaurar cópia de segurança?"
            description="A restauração substitui os dados de todas as clínicas pelos dados da cópia e encerra as sessões. Digite RESTAURAR para continuar."
            confirmLabel="Restaurar dados" busy={vm.busy} onConfirm={vm.restore} onOpenChange={open => { if (!open && !vm.busy) vm.choose(null); }}>
            <Field label="Confirmação"><Input value={vm.confirmation} onChange={event => vm.confirm(event.target.value)} autoComplete="off"/></Field>
            {vm.error && <ErrorState error={vm.error}/>}
        </ConfirmDialog>
    </div>;
}

const statusIcons = { ok: CircleCheck, warn: TriangleAlert, bad: OctagonAlert, info: FlaskConical };

function Status({ tone, label, value, hint }) {
    const Icon = statusIcons[tone];
    return <div className={styles.backupStat} data-tone={tone}>
        <span className={styles.statLabel}>{label}</span>
        <strong><Icon aria-hidden="true"/>{value}</strong>
        <span className={styles.statHint}>{hint}</span>
    </div>;
}
