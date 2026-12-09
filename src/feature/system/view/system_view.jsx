import { Download, LockKeyhole, RefreshCw, RotateCcw, Search, ShieldCheck, Users } from 'lucide-react';
import { ForbiddenPage } from '../../../app/app_shell.jsx';
import { dateShort } from '../../../component/format.js';
import { Alert, Badge, Button, Card, ConfirmDialog, ErrorState, Field, FormGrid, Input, PageHeader, Segmented, Select, Skeleton, Stat } from '../../../component/ui/index.js';
import { useSystemAudit, useSystemOverview, useSystemPage, useSystemSessions } from '../view_model/use_system.js';
import styles from './system.module.css';

const sections = [{ value: 'overview', label: 'Visão geral' }, { value: 'audit', label: 'Auditoria' }, { value: 'sessions', label: 'Sessões' }];
const backupKinds = { daily: 'Diária', weekly: 'Semanal', safety: 'Antes da restauração' };
const dateTime = value => `${dateShort(value)} ${value.slice(11, 16)}`;
const milliseconds = value => `${value} ms`;
const units = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function SystemPage() {
    const vm = useSystemPage();
    if (!vm.allowed)
        return <ForbiddenPage/>;
    return <div className={styles.stack}>
        <PageHeader title="Administração do sistema"/>
        <Segmented label="Administração do sistema" options={sections} value={vm.active} onChange={vm.changeTab}/>
        {vm.active === 'audit' ? <Audit/> : vm.active === 'sessions' ? <Sessions/> : <Overview/>}
    </div>;
}

function Overview() {
    const vm = useSystemOverview();
    const data = vm.query.data;
    const total = data?.total;
    return <div className={styles.stack}>
        <div className={styles.toolbar}>
            <Field label="Janela das métricas"><Select value={vm.hours} onChange={event => vm.setHours(event.target.value)}>
                <option value="24">Últimas 24 horas</option><option value="168">Últimos 7 dias</option>
            </Select></Field>
            <Button variant="secondary" icon={RefreshCw} onClick={() => { vm.query.reload(); vm.backups.reload(); }}>Atualizar</Button>
        </div>
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : !data ? <Skeleton rows={3}/> : <>
            <div className={styles.stats}>
                <Stat label="API" icon={ShieldCheck} value="No ar" hint={`Versão ${data.version.slice(0, 12)} · ${dateTime(data.checkedAt)}`}/>
                <Stat label="Banco de dados" value={data.databaseUp ? 'No ar' : 'Indisponível'} hint={`Dados e índices: ${bytes(data.databaseBytes)}`}/>
                <Stat label="Tempo de resposta" value={total?.requests ? milliseconds(total.averageMs) : '—'} hint={total?.requests ? `P95: ${milliseconds(total.p95Ms)}` : 'Sem requisições registradas'}/>
                <Stat label="Erros" value={total?.errors ?? '—'} hint={total?.requests ? `${units.format(total.errors / total.requests * 100)}% de ${total.requests} requisições` : undefined}/>
            </div>
            <div className={styles.split}>
                <Card title="Tempo de resposta">
                    {data.trend.length > 1 && <LatencyChart rows={data.trend}/>}
                    {!!data.trend.length && <p className={styles.legend}>Linha contínua: média · linha tracejada: P95</p>}
                    {!!data.trend.length && <details><summary>Ver dados por período</summary><MetricRows rows={data.trend.map(row => ({ ...row, label: periodLabel(row.label) }))} first="Período"/></details>}
                    {!data.trend.length && <p>Sem métricas no período selecionado.</p>}
                </Card>
                <Backups vm={vm} free={data.backupFreeBytes}/>
            </div>
            <Card title="Desempenho por rota"><MetricRows rows={data.routes} first="Rota"/></Card>
            <Card title="Erros recentes"><Rows columns={['Quando', 'Rota', 'Código', 'Mensagem']}
                rows={data.errors.map((row, index) => ({ key: index, cells: [dateTime(row.when), row.route, <Badge key="status">{row.status}</Badge>, row.message] }))}
                empty="Nenhum erro registrado no período."/></Card>
        </>}
    </div>;
}

function LatencyChart({ rows }) {
    const max = Math.max(1, ...rows.map(row => Math.max(row.averageMs, row.p95Ms)));
    const points = column => rows.map((row, index) => `${index / (rows.length - 1) * 400},${135 - row[column] / max * 125}`).join(' ');
    return <div aria-hidden="true" className={styles.chart}>
        <span>{milliseconds(max)}</span>
        <svg viewBox="0 0 400 140" preserveAspectRatio="none" fill="none" focusable="false">
            <path d="M0 10H400 M0 72H400 M0 135H400" stroke="var(--border)" vectorEffect="non-scaling-stroke"/>
            <polyline points={points('averageMs')} stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
            <polyline points={points('p95Ms')} stroke="var(--destructive)" strokeWidth="2" strokeDasharray="5 3" vectorEffect="non-scaling-stroke"/>
        </svg>
        <div><span>{periodLabel(rows[0].label)}</span><span>{periodLabel(rows.at(-1).label)}</span></div>
    </div>;
}

function periodLabel(label) {
    return label.includes('T') ? `${dateShort(label)} ${label.slice(11, 16)}` : dateShort(label);
}

function bytes(size) {
    if (size == null)
        return '—';
    if (size >= 1024 ** 3)
        return `${units.format(size / 1024 ** 3)} GB`;
    if (size >= 1024 ** 2)
        return `${units.format(size / 1024 ** 2)} MB`;
    return `${units.format(size / 1024)} KB`;
}

function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Backups({ vm, free }) {
    const items = vm.backups.data?.items ?? [];
    return <Card className={styles.stack} title="Cópias de segurança">
        <p className={styles.legend}>7 cópias diárias e 4 semanais · {bytes(free)} livres no armazenamento</p>
        {vm.restoring && <Alert title="Restauração solicitada">O sistema pausa os atendimentos enquanto a cópia é aplicada. Ao concluir, as sessões são encerradas.</Alert>}
        {vm.status === 'SUCCEEDED' && <Alert tone="success" title="Restauração concluída"/>}
        {vm.status === 'FAILED' && <Alert tone="danger" title="A restauração falhou">Consulte os registros do serviço de cópias.</Alert>}
        {vm.error && !vm.chosen && <ErrorState error={vm.error}/>}
        {vm.backups.error ? <ErrorState error={vm.backups.error} onRetry={vm.backups.reload}/> : !vm.backups.data ? <Skeleton rows={2}/>
            : items.length ? <ul className={styles.backups}>{items.map(item => <li key={item.name}>
                <div><b>{dateTime(item.createdAt)}</b><span>{backupKinds[item.kind]} · {bytes(item.bytes)}</span></div>
                <Button variant="secondary" icon={Download} onClick={() => vm.download(item.name, saveFile)} aria-label={`Baixar cópia de ${dateTime(item.createdAt)}`}>Baixar</Button>
                <Button variant="ghost" icon={RotateCcw} disabled={vm.restoring} onClick={() => vm.choose(item.name)}
                    aria-label={`Restaurar cópia de ${dateTime(item.createdAt)}`}>Restaurar</Button>
            </li>)}</ul> : <p>Nenhuma cópia concluída.</p>}
        <ConfirmDialog open={Boolean(vm.chosen)} title="Restaurar cópia de segurança?"
            description="A restauração substitui os dados de todas as clínicas pelos dados da cópia e encerra as sessões. Digite RESTAURAR para continuar."
            confirmLabel="Restaurar dados" busy={vm.busy} onConfirm={vm.restore} onOpenChange={open => { if (!open && !vm.busy) vm.choose(null); }}>
            <Field label="Confirmação"><Input value={vm.confirmation} onChange={event => vm.confirm(event.target.value)} autoComplete="off"/></Field>
            {vm.error && <ErrorState error={vm.error}/>}
        </ConfirmDialog>
    </Card>;
}

function Audit() {
    const vm = useSystemAudit();
    const items = vm.query.data?.items ?? [];
    return <Card className={styles.stack} title="Histórico de alterações">
        <form className={styles.stack} onSubmit={event => { event.preventDefault(); vm.apply(); }}>
            <FormGrid>
                <Field label="De"><Input type="date" required value={vm.form.from} max={vm.form.to} onChange={event => vm.change('from', event.target.value)}/></Field>
                <Field label="Até"><Input type="date" required value={vm.form.to} min={vm.form.from} onChange={event => vm.change('to', event.target.value)}/></Field>
            </FormGrid>
            <Field label="Buscar pessoa" optional><Input icon={Search} type="search" maxLength={100} onChange={event => vm.setSearch(event.target.value)}/></Field>
            {vm.people.data?.length > 0 && <div className={styles.actions} role="group" aria-label="Resultados da busca de pessoa">
                {vm.people.data.map(person => <Button key={person.id} variant={vm.form.person === person.id ? 'primary' : 'secondary'}
                    aria-pressed={vm.form.person === person.id} onClick={() => vm.change('person', person.id)}>{person.name} · {person.login}</Button>)}
            </div>}
            {vm.people.error && <ErrorState error={vm.people.error} onRetry={vm.people.reload}/>}
            <div className={styles.actions}>
                <Button type="submit">Aplicar filtros</Button>
                {vm.form.person != null && <Button variant="secondary" onClick={() => vm.change('person', null)}>Limpar pessoa</Button>}
            </div>
        </form>
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : vm.query.loading ? <Skeleton rows={4}/> : <>
            <Rows columns={['Quando', 'Pessoa', 'Registro', 'Ação']} rows={items.map(row => ({ key: row.id,
                cells: [dateTime(row.when), `${row.person} · ${row.login}`, `${row.table} #${row.recordId}`, row.action.replaceAll('_', ' ').toLowerCase()] }))}
                empty="Nenhum evento encontrado com esses filtros."/>
            <Pager vm={vm}/>
        </>}
    </Card>;
}

function Sessions() {
    const vm = useSystemSessions();
    return <Card title="Sessões abertas" action={<Button variant="secondary" icon={RefreshCw} onClick={vm.query.reload}>Atualizar</Button>}>
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : vm.query.loading ? <Skeleton rows={3}/> : <>
            <Rows columns={['Pessoa', 'Sessões', 'Última renovação', 'Ação']} empty="Nenhuma sessão aberta."
                rows={(vm.query.data?.items ?? []).map(row => ({ key: row.userId, cells: [<span key="person"><Users aria-hidden="true" className={styles.inlineIcon}/>{row.name} · {row.login}</span>,
                    row.count, dateTime(row.renewedAt), <Button key="revoke" variant="secondary" icon={LockKeyhole} onClick={() => vm.choose(row)}>Encerrar sessões</Button>] }))}/>
            <Pager vm={vm}/>
        </>}
        <ConfirmDialog open={Boolean(vm.chosen)} title="Encerrar sessões?" description={`${vm.chosen?.name ?? 'A pessoa'} precisará entrar novamente.`}
            confirmLabel="Encerrar sessões" busy={vm.busy} onConfirm={vm.revoke} onOpenChange={open => { if (!open && !vm.busy) vm.choose(null); }}>
            {vm.error && <ErrorState error={vm.error}/>}
        </ConfirmDialog>
    </Card>;
}

function Pager({ vm }) {
    if (!vm.page && !vm.query.data?.more)
        return null;
    return <nav className={styles.actions} aria-label="Páginas de resultados">
        <Button variant="secondary" disabled={vm.page === 0} onClick={() => vm.setPage(vm.page - 1)}>Anterior</Button>
        <span>Página {vm.page + 1}</span>
        <Button variant="secondary" disabled={!vm.query.data?.more} onClick={() => vm.setPage(vm.page + 1)}>Próxima</Button>
    </nav>;
}

function MetricRows({ rows, first }) {
    const [page, setPage] = useState(0);
    const size = 20;
    const active = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
    const start = active * size;
    return <>
        <Rows columns={[first, 'Requisições', 'Erros', 'Média', 'P95']} empty="Sem requisições no período."
            rows={rows.slice(start, start + size).map(row => ({ key: row.label,
                cells: [row.label, row.requests, row.errors, milliseconds(row.averageMs), milliseconds(row.p95Ms)] }))}/>
        {rows.length > size && <nav className={styles.actions} aria-label={`Páginas de métricas por ${first.toLowerCase()}`}>
            <Button variant="secondary" disabled={!active} onClick={() => setPage(active - 1)}>Anterior</Button>
            <span>{start + 1} a {Math.min(start + size, rows.length)} de {rows.length}</span>
            <Button variant="secondary" disabled={start + size >= rows.length} onClick={() => setPage(active + 1)}>Próxima</Button>
        </nav>}
    </>;
}

function Rows({ columns, rows, empty }) {
    if (!rows.length)
        return <p>{empty}</p>;
    return <table className={styles.table} role="table">
        <thead role="rowgroup"><tr role="row">{columns.map(column => <th scope="col" role="columnheader" key={column}>{column}</th>)}</tr></thead>
        <tbody role="rowgroup">{rows.map(row => <tr role="row" key={row.key}>{row.cells.map((cell, index) => <td key={columns[index]} role="cell">
            <span className={styles.mobileLabel} aria-hidden="true">{columns[index]}</span>{cell}</td>)}</tr>)}</tbody>
    </table>;
}
import { useState } from 'react';
