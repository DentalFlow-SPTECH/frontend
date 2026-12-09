import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { ForbiddenPage } from '../../../app/app_shell.jsx';
import { brl, dateShort, monthName } from '../../../component/format.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { MonthSelect } from '../../../component/ui/month_select.jsx';
import { Badge, Button, ButtonLink, Card, ConfirmDialog, ErrorState, Field, FormGrid, Input, PageHeader, Panel, Segmented, Select, Skeleton, Stat } from '../../../component/ui/index.js';
import { AppointmentDetail } from '../../agenda/view/appointment_detail.jsx';
import { TimeGrid } from '../../agenda/view/time_grid.jsx';
import { blockKinds, weekdays } from '../model/dentist_schedule.js';
import { useDentistArea, useDentistHours, useDentistPerformance, useDentistWeek } from '../view_model/use_dentist_area.js';
import styles from './clinic_workspaces.module.css';

export function DentistAreaPage() {
    const vm = useDentistArea();
    if (!vm.allowed)
        return <ForbiddenPage/>;
    const dentist = vm.dentist.data;
    const header = { title: dentist?.name ?? 'Área do dentista', back: vm.back,
        subtitle: [dentist?.specialty, dentist?.cro, vm.clinicName].filter(Boolean).join(' · ') };
    const tabs = <div className={styles.tabs}><Segmented label="Área do dentista" options={vm.tabs} value={vm.active} onChange={vm.changeTab}/></div>;
    if (vm.dentist.error || !dentist)
        return <><PageHeader {...header}/>{vm.dentist.error ? <ErrorState error={vm.dentist.error} onRetry={vm.dentist.reload}/> : <Skeleton rows={3}/>}</>;
    if (vm.active === 'agenda')
        return <DentistWeek key={vm.id} id={vm.id} header={header} tabs={tabs}/>;
    if (vm.active === 'horarios')
        return <><PageHeader {...header}/>{tabs}<DentistHours key={vm.id} id={vm.id} edit={vm.edit}/></>;
    return <DentistPerformance key={vm.id} id={vm.id} header={header} tabs={tabs}/>;
}

function DentistWeek({ id, header, tabs }) {
    const vm = useDentistWeek(id);
    return <>
        <PageHeader {...header} actions={vm.actions.canCreate && <ButtonLink to={vm.newLink} icon={Plus}>Agendar consulta</ButtonLink>}/>
        {tabs}
        <div className={styles.toolbar}>
            <h2>{vm.title} · {vm.total} {vm.total === 1 ? 'consulta' : 'consultas'}</h2>
            <div className={styles.actions}>
                <Button icon={ChevronLeft} variant="secondary" onClick={() => vm.move(-1)}>Semana anterior</Button>
                <Button variant="secondary" onClick={vm.goToday}>Hoje</Button>
                <Button icon={ChevronRight} variant="secondary" onClick={() => vm.move(1)}>Próxima semana</Button>
            </div>
        </div>
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/>
            : vm.query.loading ? <Skeleton rows={1} height={360}/>
            : <TimeGrid label={`Agenda de ${header.title}`} columns={vm.columns} from={vm.window.from} to={vm.window.to}
                now={vm.now} onSelect={vm.open} onCreate={vm.actions.canCreate ? vm.createAt : undefined} showDentist={false} selectedId={vm.selected?.id}/>}
        <Panel open={Boolean(vm.selected)} onOpenChange={open => { if (!open) vm.select(null); }} title="Consulta">
            {vm.selected && <AppointmentDetail item={vm.selected} today={vm.today} actions={vm.actions}/>}
        </Panel>
    </>;
}

function DentistHours({ id, edit }) {
    const vm = useDentistHours(id);
    const { confirmation } = useUnsaved(vm.dirty || Boolean(vm.block?.reason), vm.busy);
    if (vm.query.error)
        return <ErrorState error={vm.query.error} onRetry={vm.query.reload}/>;
    if (!vm.query.data)
        return <Skeleton rows={2} height={160}/>;
    const blocks = vm.query.data.blocks;
    return <div className={styles.split}>
        <Card title="Jornada da semana">
            {!vm.work.length && <p>Sem jornada cadastrada. A agenda aceita horários livres em qualquer dia.</p>}
            <form className={styles.stack} onSubmit={event => { event.preventDefault(); vm.saveHours(); }}>
                {weekdays.map((day, i) => {
                    const indices = vm.work.flatMap((interval, index) => interval.weekday === i + 1 ? [index] : []);
                    return <fieldset className={styles.day} key={day}>
                        <legend>{day}</legend>
                        {indices.length === 0 && <span className={styles.note}>{vm.work.length ? 'Sem atendimento' : 'Sem horário definido'}</span>}
                        {indices.map((index, slot) => <div className={styles.interval} key={index}>
                            <Field label={`Início ${slot + 1}`}><Input type="time" required readOnly={!edit} value={vm.work[index].start}
                                onChange={event => vm.change(index, 'start', event.target.value)}/></Field>
                            <Field label={`Fim ${slot + 1}`}><Input type="time" required readOnly={!edit} value={vm.work[index].end}
                                onChange={event => vm.change(index, 'end', event.target.value)}/></Field>
                            {edit && <Button variant="ghost" icon={Trash2} onClick={() => vm.removeHour(index)}>Remover intervalo</Button>}
                        </div>)}
                        {edit && indices.length < 5 && <Button variant="secondary" size="sm" icon={Plus} onClick={() => vm.addHour(i + 1)}>Adicionar horário</Button>}
                    </fieldset>;
                })}
                {vm.error && !vm.block && !vm.remove && <ErrorState error={vm.error}/>}
                {edit && <div className={styles.actions}><Button type="submit" busy={vm.busy} disabled={!vm.dirty}>Salvar jornada</Button></div>}
            </form>
        </Card>
        <Card title="Bloqueios">
            {blocks.length ? <ul className={styles.records}>{blocks.map(block => <li key={block.id}>
                <div><strong>{blockPeriod(block)}</strong><span>{block.reason}</span></div>
                <Badge>{blockKinds[block.type]}</Badge>
                {edit && <Button variant="ghost" icon={Trash2} onClick={() => vm.selectRemove(block)}>Remover bloqueio</Button>}
            </li>)}</ul> : <p>Nenhum bloqueio atual ou futuro.</p>}
            {edit && <Button variant="secondary" icon={Plus} onClick={() => vm.editBlock(true)}>Novo bloqueio</Button>}
            <p className={styles.note}>Para bloquear um período com consultas, remarque os horários exibidos no aviso ao salvar.</p>
        </Card>
        <Panel open={Boolean(vm.block)} onOpenChange={open => { if (!open && !vm.busy) vm.editBlock(false); }} title="Novo bloqueio">
            {vm.block && <form className={styles.stack} onSubmit={event => { event.preventDefault(); vm.saveBlock(); }}>
                <FormGrid columns={1}>
                    <Field label="Início do bloqueio"><Input type="datetime-local" required value={vm.block.start} onChange={event => vm.changeBlock('start', event.target.value)}/></Field>
                    <Field label="Fim do bloqueio"><Input type="datetime-local" required value={vm.block.end} onChange={event => vm.changeBlock('end', event.target.value)}/></Field>
                    <Field label="Tipo"><Select value={vm.block.type} onChange={event => vm.changeBlock('type', event.target.value)}>
                        {Object.entries(blockKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </Select></Field>
                    <Field label="Motivo"><Input required maxLength={160} value={vm.block.reason} onChange={event => vm.changeBlock('reason', event.target.value)}/></Field>
                </FormGrid>
                {vm.error && <ErrorState error={vm.error}/>}
                <Button type="submit" busy={vm.busy}>Salvar bloqueio</Button>
            </form>}
        </Panel>
        <ConfirmDialog open={Boolean(vm.remove)} title="Remover bloqueio?" description={vm.remove && `${blockPeriod(vm.remove)} ficará disponível para agendamentos na jornada.`}
            confirmLabel="Remover bloqueio" busy={vm.busy} onConfirm={vm.removeBlock} onOpenChange={open => { if (!open && !vm.busy) vm.selectRemove(null); }}>
            {vm.error && vm.remove && <ErrorState error={vm.error}/>}
        </ConfirmDialog>
        <ConfirmDialog open={Boolean(confirmation)} onOpenChange={open => { if (!open) confirmation?.stay(); }} tone="neutral"
            title="Descartar alterações?" description="As alterações de horário ainda não foram salvas." confirmLabel="Descartar alterações"
            cancelLabel="Continuar editando" onConfirm={confirmation?.discard}/>
    </div>;
}

function blockPeriod(block) {
    return `${dateShort(block.start)} ${block.start.slice(11, 16)} a ${dateShort(block.end)} ${block.end.slice(11, 16)}`;
}

function DentistPerformance({ id, header, tabs }) {
    const vm = useDentistPerformance(id);
    const current = vm.current;
    const previous = vm.previous;
    const months = vm.query.data?.months ?? [];
    const max = Math.max(1, ...months.map(row => row.revenue));
    const compare = (value, format) => `${format(previous[value])} no mês anterior`;
    return <>
        <PageHeader {...header} actions={<MonthSelect label="Mês do desempenho" value={vm.period} onChange={vm.setPeriod}/>}/>
        {tabs}
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : !current ? <Skeleton rows={3}/> : <div className={styles.stack}>
            <div className={styles.stats}>
                <Stat label="Atendimentos" value={current.visits} hint={compare('visits', String)}/>
                <Stat label="Faturamento" value={brl(current.revenue)} hint={compare('revenue', brl)}/>
                <Stat label="Ticket médio" value={brl(current.averageTicket)} hint={compare('averageTicket', brl)}/>
                <Stat label="Faltas e cancelamentos" value={current.missed + current.cancelled} hint={`${previous.missed + previous.cancelled} no mês anterior`}/>
            </div>
            <div className={styles.split}>
                <Card title="Faturamento por mês">
                    <ul className={styles.bars} aria-hidden="true">{months.map(row => <li key={row.month}>
                        <span style={{ height: `${Math.max(1, row.revenue / max * 100)}%` }} data-current={row === current}/>
                        <small>{monthName(Number(row.month.slice(5))).slice(0, 3)}</small>
                    </li>)}</ul>
                    <details className={styles.data}><summary>Ver dados mensais</summary>
                        <ul className={styles.records}>{months.map(row => <li key={row.month}><b>{monthName(Number(row.month.slice(5)))} de {row.month.slice(0, 4)}</b>
                            <span>{brl(row.revenue)} · {row.visits} atendimentos · {row.missed} faltas · {row.cancelled} cancelamentos · {row.newPatients} pacientes novos</span></li>)}</ul>
                    </details>
                </Card>
                <Card title="Procedimentos mais feitos">
                    <ul className={styles.records}>{vm.query.data.procedures.map(row => <li key={row.name}><span>{row.name}</span><b>{row.visits}</b></li>)}</ul>
                    {!vm.query.data.procedures.length && <p>Sem procedimentos registrados no mês.</p>}
                    <p><strong>{current.newPatients}</strong> pacientes novos · {previous.newPatients} no mês anterior</p>
                </Card>
            </div>
        </div>}
    </>;
}
