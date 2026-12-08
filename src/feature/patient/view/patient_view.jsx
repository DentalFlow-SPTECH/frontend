import { Link } from 'react-router-dom';
import { CalendarPlus, Cake, ChevronRight, IdCard, Mail, MapPin, MessageCircle, Pencil, Phone, Search, UserPlus, UserRound, Users } from 'lucide-react';
import { AddressFields, Alert, Avatar, Button, ButtonLink, Card, ConfirmDialog, DefinitionList, EmptyState, ErrorState, ExternalButton, Field, FormGrid, FormPage, Input, ListHeader, PageHeader, Paginated, Skeleton, StatusPill } from '../../../component/ui/index.js';
import { ageOf, brl, dateShort, maskCep, maskCpf, maskPhone, telLink, timeOf, whatsappLink } from '../../../component/format.js';
import { patientSummary } from '../model/patient_model.js';
import { usePatientDetailViewModel, usePatientFormViewModel, usePatientListViewModel } from '../view_model/use_patient_view_models.js';
import { paymentLabels } from '../../daily_map/model/daily_map_model.js';
import styles from './patient.module.css';

export function PatientListPage() {
    const vm = usePatientListViewModel();
    return <>
        <PageHeader title="Pacientes" subtitle={vm.loading ? 'Carregando…' : `${vm.total} ${vm.total === 1 ? 'cadastrado' : 'cadastrados'}`}
            actions={vm.canCreate && <ButtonLink to="/pacientes/novo" icon={UserPlus} className={styles.newDesktop}>Novo paciente</ButtonLink>}/>
        <div className={styles.search}>
            <label htmlFor="patient_search" className="sr-only">Buscar paciente</label>
            <Input id="patient_search" icon={Search} type="search" value={vm.term} onChange={event => vm.setTerm(event.target.value)} placeholder="Buscar pelo nome, CPF ou telefone" autoComplete="off"/>
        </div>
        {vm.error && !vm.total ? <ErrorState error={vm.error} onRetry={vm.reload}/>
            : vm.loading ? <Skeleton rows={8} height={60}/>
            : !vm.total ? <EmptyState icon={Users} title="Nenhum paciente cadastrado" action={vm.canCreate && <ButtonLink to="/pacientes/novo" icon={UserPlus}>Cadastrar o primeiro paciente</ButtonLink>}>Os pacientes cadastrados aparecem aqui, em ordem alfabética.</EmptyState>
            : <Paginated pager={vm.pager} noun="pacientes" className={styles.paged}><div className={styles.list}>
                {(vm.term || vm.columns.active) && <p className={styles.count} role="status">{vm.count} {vm.count === 1 ? 'paciente encontrado' : 'pacientes encontrados'}</p>}
                <ListHeader className={styles.head} filters={vm.columns.controls} columns={['', 'Paciente', 'Celular', 'CPF', '', 'WhatsApp']}/>
                {!vm.count && <EmptyState icon={Search} title="Ninguém encontrado" action={vm.columns.active
                    ? <Button variant="secondary" onClick={vm.columns.clear}>Limpar filtros de coluna</Button>
                    : <Button variant="secondary" onClick={() => vm.setTerm('')}>Limpar a busca</Button>}/>}
                {vm.groups.map(group => <section key={group.letter ?? 'ordered'} aria-label={group.letter ? `Letra ${group.letter}` : 'Pacientes encontrados'}>
                    {group.letter && <h2 className={styles.letter}>{group.letter}</h2>}
                    <ul className={styles.rows}>
                        {group.items.map(patient => {
                            const whatsapp = whatsappLink(patient.phone);
                            return <li key={patient.id} className={styles.row}>
                                <Link to={`/pacientes/${patient.id}`} className={styles.rowMain}>
                                    <Avatar name={patient.name}/>
                                    <span className={styles.rowText}><b>{patient.name}</b><small>{patient.active === false ? 'Paciente inativo' : patientSummary(patient) || 'Sem dados adicionais'}</small></span>
                                    <span className={styles.rowPhone}><span className="sr-only">Celular: </span>{patient.phone ? maskPhone(patient.phone) : '—'}</span>
                                    <span className={styles.rowCpf}><span className="sr-only">CPF: </span>{maskCpf(patient.cpf)}</span>
                                    <ChevronRight aria-hidden="true" className={styles.chevron}/>
                                </Link>
                                {whatsapp && <a className={styles.whats} href={whatsapp} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${patient.name}`}><MessageCircle aria-hidden="true"/>WhatsApp</a>}
                            </li>;
                        })}
                    </ul>
                </section>)}
            </div></Paginated>}
        {vm.canCreate && <ButtonLink to="/pacientes/novo" icon={UserPlus} className={styles.fab}>Novo paciente</ButtonLink>}
    </>;
}

export function PatientDetailPage() {
    const vm = usePatientDetailViewModel();
    if (vm.error && !vm.patient)
        return <><PageHeader title="Paciente" back={{ to: '/pacientes', label: 'Pacientes' }}/><ErrorState error={vm.error} onRetry={vm.reload}/></>;
    if (vm.loading || !vm.patient)
        return <><PageHeader title="Paciente" back={{ to: '/pacientes', label: 'Pacientes' }}/><Skeleton rows={3} height={140}/></>;
    const { patient } = vm;
    const age = ageOf(patient.birthDate);
    const whatsapp = whatsappLink(patient.phone);
    const tel = telLink(patient.phone);
    return <>
        <PageHeader title={patient.name} subtitle={vm.active ? 'Paciente ativo' : 'Paciente inativo'} back={{ to: '/pacientes', label: 'Pacientes' }}
            actions={(vm.canEdit || vm.canChangeStatus) && <div className={styles.recordActions}>
                {vm.canEdit && <ButtonLink to={`/pacientes/${patient.id}/editar`} variant="secondary" icon={Pencil}>Editar</ButtonLink>}
                {vm.canChangeStatus && <Button variant={vm.active ? 'danger' : 'secondary'} onClick={() => vm.showConfirm(true)}>{vm.active ? 'Inativar paciente' : 'Reativar paciente'}</Button>}
            </div>}/>
        <div className={styles.detail}>
            <Card className={styles.profile}>
                <Avatar name={patient.name} size="xl"/>
                <div><p className={styles.profileName}>{patient.name}</p><p className={styles.muted}>{[age !== null && `${age} anos`, patient.neighborhood].filter(Boolean).join(' · ')}</p></div>
                <div className={styles.profileActions}>
                    {vm.active && vm.canSchedule && <ButtonLink to={`/agenda/nova?paciente=${patient.id}`} icon={CalendarPlus}>Agendar consulta</ButtonLink>}
                    {whatsapp && <ExternalButton href={whatsapp} variant="whatsapp" icon={MessageCircle}>WhatsApp</ExternalButton>}
                    {tel && <a href={tel} className={styles.callLink}><Phone aria-hidden="true"/>Ligar</a>}
                </div>
            </Card>
            <PatientHistory vm={vm}/>
            <div className={styles.cards}>
                <Card title="Contato"><DefinitionList items={[{ icon: Phone, label: 'Celular', value: patient.phone && maskPhone(patient.phone) }, { icon: Mail, label: 'E-mail', value: patient.email }]}/></Card>
                <Card title="Documento"><DefinitionList items={[{ icon: IdCard, label: 'CPF', value: maskCpf(patient.cpf) }, { icon: Cake, label: 'Nascimento', value: patient.birthDate && `${dateShort(patient.birthDate)}${age !== null ? ` · ${age} anos` : ''}` }]}/></Card>
                <Card title="Endereço"><DefinitionList items={[{ icon: MapPin, label: 'Rua e número', value: patient.address }, { icon: MapPin, label: 'Bairro e CEP', value: `${patient.neighborhood} · ${maskCep(patient.zipCode)}` }]}/></Card>
            </div>
        </div>
        <ConfirmDialog open={vm.confirming} onOpenChange={vm.showConfirm} title={vm.active ? 'Inativar paciente?' : 'Reativar paciente?'}
            description={vm.active ? 'A ficha e as consultas marcadas serão preservadas. Para agendar um novo atendimento, reative o paciente.' : 'O paciente ficará disponível para novos agendamentos.'}
            confirmLabel={vm.active ? 'Inativar paciente' : 'Reativar paciente'} tone={vm.active ? 'danger' : 'primary'} busy={vm.busy} onConfirm={vm.changeStatus}>
            {vm.failure && <Alert tone="danger">{vm.failure}</Alert>}
        </ConfirmDialog>
    </>;
}

function PatientHistory({ vm }) {
    if (vm.history.error)
        return <Card title="Histórico do paciente"><ErrorState error={vm.history.error} onRetry={vm.history.reload}/></Card>;
    if (vm.history.firstLoad)
        return <Card title="Histórico do paciente"><Skeleton rows={2} height={54}/></Card>;
    return <div className={styles.history}>
        <Card title="Histórico de consultas">
            {vm.visits.total ? <Paginated pager={vm.visits} noun="consultas"><ul className={styles.historyRows}>
                {vm.visits.items.map(visit => <li key={visit.id}>
                    <div>{vm.canSeeAgenda ? <Link to={'/agenda?ver=dia&data=' + visit.scheduledAt.slice(0, 10) + '&consulta=' + visit.id}>{visit.procedure}</Link> : <b>{visit.procedure}</b>}
                        <small>{dateShort(visit.scheduledAt)} · {timeOf(visit.scheduledAt)} · {visit.dentist}</small></div>
                    <StatusPill status={visit.status}/>
                </li>)}
            </ul></Paginated> : <p className={styles.muted}>Nenhuma consulta registrada.</p>}
        </Card>
        {vm.canSeePayments && <Card title="Pagamentos">
            {vm.payments.total ? <Paginated pager={vm.payments} noun="pagamentos"><ul className={styles.historyRows}>
                {vm.payments.items.map(payment => <li key={payment.id}>
                    <div><strong>{paymentLabels[payment.paymentCode] ?? 'Forma de pagamento não informada'}</strong>
                        <small>{[dateShort(payment.date), payment.procedure].filter(Boolean).join(' · ')}</small></div>
                    <strong>{payment.value == null ? 'Valor não informado' : brl(payment.value)}</strong>
                </li>)}
            </ul></Paginated> : <p className={styles.muted}>Nenhum pagamento registrado.</p>}
        </Card>}
    </div>;
}

export function PatientFormPage() {
    const vm = usePatientFormViewModel();
    const { form, errors } = vm;
    const input = (field, props = {}) => <Input value={form[field]} onChange={event => vm.change(field, event.target.value)} {...props}/>;
    return <FormPage title={vm.editing ? 'Editar paciente' : 'Novo paciente'} back={{ to: vm.backLink, label: vm.editing ? 'Ficha do paciente' : 'Voltar' }} vm={vm}
        submitLabel={vm.editing ? 'Salvar alterações' : 'Salvar paciente'} skeleton={{ rows: 3, height: 160 }}
        notice={Object.keys(errors).some(key => errors[key]) && <Alert tone="warning">Confira os campos destacados abaixo.</Alert>}>
        {form && <>
            <Card title={<span className={styles.sectionTitle}><UserRound aria-hidden="true"/>Quem é o paciente</span>}>
                <FormGrid>
                    <Field label="Nome completo" error={errors.name} className="full">{input('name', { autoComplete: 'name', maxLength: 100 })}</Field>
                    <Field label="CPF" error={errors.cpf}>{input('cpf', { inputMode: 'numeric', placeholder: '000.000.000-00' })}</Field>
                    <Field label="Data de nascimento" optional error={errors.birthDate}>{input('birthDate', { type: 'date' })}</Field>
                </FormGrid>
            </Card>
            <Card title={<span className={styles.sectionTitle}><MessageCircle aria-hidden="true"/>Como falar com ele(a)</span>}>
                <FormGrid>
                    <Field label="Celular / WhatsApp" optional error={errors.phone}>{input('phone', { inputMode: 'tel', autoComplete: 'tel', placeholder: '(00) 00000-0000' })}</Field>
                    <Field label="E-mail" optional error={errors.email}>{input('email', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'nome@email.com' })}</Field>
                </FormGrid>
            </Card>
            <Card title={<span className={styles.sectionTitle}><MapPin aria-hidden="true"/>Endereço</span>}>
                <AddressFields form={form} errors={errors} cep={vm.cep} onChange={vm.change}/>
            </Card>
        </>}
    </FormPage>;
}
