import { Building2, Plus, Search, Users } from 'lucide-react';
import { ForbiddenPage } from '../../../app/app_shell.jsx';
import { brl } from '../../../component/format.js';
import { MonthSelect } from '../../../component/ui/month_select.jsx';
import { Alert, Badge, Button, ButtonLink, Card, Combobox, ConfirmDialog, ErrorState, Field, Input, Page, PageHeader, Skeleton, Stat } from '../../../component/ui/index.js';
import { roleLabel } from '../../auth/model/auth_model.js';
import { useAllClinics, useClinicMemberships, useManagedClinics } from '../view_model/use_managed_clinics.js';
import { ClinicFormPage } from './clinic_view.jsx';
import styles from './clinic_workspaces.module.css';

export function ManagedClinicsPage() {
    const clinics = useManagedClinics();
    if (!clinics.length)
        return <ForbiddenPage/>;
    return <Page width="wide">
        <PageHeader title="Minhas clínicas" back={{ to: '/clinica', label: 'Clínica' }} actions={<ButtonLink to="/clinicas/nova" icon={Plus}>Nova clínica</ButtonLink>}/>
        <Card title="Clínicas que você administra">
            <ul className={styles.records}>{clinics.map(clinic => <li key={clinic.id}>
                <b>{clinic.name}</b><ButtonLink to={`/clinicas/${clinic.id}/acessos`} variant="secondary" icon={Users}>Gerenciar acessos</ButtonLink>
            </li>)}</ul>
        </Card>
    </Page>;
}

export function CreateClinicPage() {
    const clinics = useManagedClinics();
    return clinics.length ? <ClinicFormPage creating/> : <ForbiddenPage/>;
}

export function ClinicMembershipsPage() {
    const vm = useClinicMemberships();
    if (!vm.clinic)
        return <ForbiddenPage/>;
    const selected = vm.selection?.member;
    const removing = vm.selection?.action === 'revoke';
    const people = vm.query.data?.items ?? [];
    const dentists = (vm.dentists.data ?? []).map(item => ({ value: item.id, label: item.name }));
    return <Page width="wide">
        <PageHeader title="Acessos por clínica" subtitle={vm.clinic.name} back={{ to: '/clinicas', label: 'Minhas clínicas' }}/>
        <Card className={styles.stack}>
            <Field label="Buscar pessoa"><Input type="search" icon={Search} maxLength={100} value={vm.search} onChange={event => vm.changeSearch(event.target.value)}/></Field>
            {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : vm.query.loading ? <Skeleton rows={4}/> : <>
                {people.length ? <ul className={styles.records}>{people.map(person => <li key={person.id}>
                    <div><b>{person.name}</b><span>{person.login} · {roleLabel(person.role)}{!person.active && ' · Conta inativa'}</span></div>
                    <Badge tone={person.member ? 'success' : 'neutral'}>{person.owner ? 'Proprietária' : person.member ? 'Com acesso' : 'Sem acesso'}</Badge>
                    {person.homeClinicId === vm.clinic.id ? <small>Clínica de origem</small> : !person.owner && <div className={styles.actions}>
                        {(!person.member || person.role === 'DENTISTA') && <Button variant="secondary" onClick={() => vm.select(person, 'grant')}>
                            {person.member ? 'Editar vínculo' : 'Conceder acesso'}</Button>}
                        {person.member && <Button variant="ghost" onClick={() => vm.select(person, 'revoke')}>Remover acesso</Button>}
                    </div>}
                </li>)}</ul> : <p>Nenhuma pessoa encontrada.</p>}
                {(vm.page > 0 || vm.query.data?.more) && <nav className={styles.actions} aria-label="Páginas de acessos">
                    <Button variant="secondary" disabled={vm.page === 0} onClick={() => vm.setPage(vm.page - 1)}>Anterior</Button>
                    <span>Página {vm.page + 1}</span>
                    <Button variant="secondary" disabled={!vm.query.data?.more} onClick={() => vm.setPage(vm.page + 1)}>Próxima</Button>
                </nav>}
            </>}
        </Card>
        <ConfirmDialog open={Boolean(selected)} title={removing ? 'Remover acesso?' : 'Salvar acesso?'}
            description={`${selected?.name ?? ''} · ${vm.clinic.name}`} tone={removing ? 'danger' : 'neutral'}
            confirmLabel={removing ? 'Remover acesso' : 'Salvar acesso'} busy={vm.busy} onConfirm={vm.save}
            onOpenChange={open => { if (!open && !vm.busy) vm.select(null); }}>
            {!removing && selected?.role === 'DENTISTA' && (vm.dentists.error ? <ErrorState error={vm.dentists.error} onRetry={vm.dentists.reload}/>
                : <Field label="Dentista vinculado" optional><Combobox options={dentists} value={vm.dentist ?? ''}
                    onChange={value => vm.setDentist(value ? Number(value) : null)} placeholder="Buscar dentista"/></Field>)}
            {vm.error && <ErrorState error={vm.error}/>}
        </ConfirmDialog>
    </Page>;
}

const sum = (rows, select) => rows.reduce((total, row) => total + (Number(select(row)) || 0), 0);
function money(rows, select) {
    if (rows.every(row => select(row) == null))
        return '—';
    return brl(sum(rows, row => Math.round(Number(select(row)) * 100)) / 100);
}

export function AllClinicsPage({ kind }) {
    const vm = useAllClinics(kind);
    const rows = vm.query.data ?? [];
    const metrics = vm.dashboard ? [
        ['Faturamento', row => row.gross, true, row => row.previousGross], ['Resultado', row => row.realResult, true, row => row.previousResult],
        ['Atendimentos', row => row.visits], ['Faltas', row => row.noShows],
    ] : [['Comprovantes pendentes', row => row.totals.documents.amount, true], ['Glosas em aberto', row => row.totals.openDenials.amount, true],
        ['Perda confirmada', row => row.totals.confirmedLoss.amount, true], ['Documentos sem valor', row => row.totals.documentsWithoutAmount]];
    const total = (select, monetary) => monetary ? money(rows, select) : sum(rows, select);
    return <Page width="wide"><PageHeader title={vm.dashboard ? 'Painel' : 'Convênios'} subtitle="Todas as clínicas"
        actions={<MonthSelect label="Mês" value={vm.period} onChange={vm.setPeriod}/>}/>
        {vm.query.error ? <ErrorState error={vm.query.error} onRetry={vm.query.reload}/> : vm.query.loading ? <Skeleton rows={3}/> : <div className={styles.stack}>
            {vm.backup.data?.failed && <Alert tone="warning" title="Cópia de segurança pendente">A cópia de ontem não foi concluída. Avise a equipe técnica.</Alert>}
            <div className={styles.stats}>{metrics.map(([label, select, monetary, previous]) => <Stat key={label} label={label}
                value={total(select, monetary)} hint={previous ? `${total(previous, true)} no mês anterior` : undefined}/>)}</div>
            <Card title="Por clínica">
                <div className={styles.clinicRows}>
                    <div className={styles.clinicRowHeader} aria-hidden="true"><span>Clínica</span>{metrics.map(([label]) => <span key={label}>{label}</span>)}
                        {vm.dashboard && <span>Pendências</span>}</div>
                    {rows.map(row => <dl key={row.id} className={styles.clinicRow} data-claims={!vm.dashboard || undefined}>
                        <div><dt>Clínica</dt><dd><Building2 aria-hidden="true"/>{row.name}</dd></div>
                        {metrics.map(([label, select, monetary]) => <div key={label}><dt>{label}</dt><dd>{monetary ? money([row], select) : select(row)}</dd></div>)}
                        {vm.dashboard && <div><dt>Pendências</dt><dd><Badge>{row.issues ? `${row.issues} ${row.issues === 1 ? 'pendência' : 'pendências'}` : 'Em dia'}</Badge></dd></div>}
                    </dl>)}
                </div>
            </Card>
        </div>}
    </Page>;
}
