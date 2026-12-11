import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { usePagination } from '../../../component/use_pagination.js';
import { useColumnPagination } from '../../../component/use_column_pagination.js';
import { useCepLookup } from '../../../component/use_cep_lookup.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { useToast } from '../../../component/ui/index.js';
import { firstName, maskCep, maskCpf, maskPhone } from '../../../component/format.js';
import { emptyPatientForm, fieldFromApiMessage, formFromPatient, groupByLetter, searchPatients, validatePatient } from '../model/patient_model.js';
import { can, permissions } from '../../auth/model/permissions.js';

const pageSize = 20;
const patientColumns = [
    { label: 'Paciente', value: patient => patient.name },
    { label: 'Celular', value: patient => maskPhone(patient.phone) },
    { label: 'CPF', value: patient => maskCpf(patient.cpf) },
];

export function usePatientListViewModel() {
    const repository = useRepository('patient');
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const term = params.get('busca') ?? '';
    const query = useQuery('patients', () => repository.list());
    const records = query.data ?? [];
    const results = searchPatients(records, term);
    const columns = useColumnPagination({ rows: results, source: records, columns: patientColumns, size: pageSize });
    const { pager, order } = columns;
    const groups = !order || order.label === 'Paciente' ? groupByLetter(pager.items) : [{ letter: null, items: pager.items }];
    return {
        loading: query.firstLoad, error: query.error, reload: query.reload,
        total: records.length, term, count: pager.total,
        groups, pager, columns, canCreate: can(user, permissions.patientCreate),
        // Trocar a busca volta para a primeira página (o parâmetro `pagina` sai junto).
        setTerm: value => setParams(value ? { busca: value } : {}, { replace: true }),
    };
}

export function usePatientDetailViewModel() {
    const repository = useRepository('patient');
    const { user } = useAuth();
    const toast = useToast();
    const { id } = useParams();
    const query = useQuery(`patient:${id}`, () => repository.get(Number(id)));
    const history = useQuery(`patient-history:${id}`, () => repository.history(Number(id)));
    const visits = usePagination(history.data?.visits ?? [], 10, 'consultas');
    const payments = usePagination(history.data?.payments ?? [], 10, 'pagamentos');
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const active = query.data?.active !== false;

    function showConfirm(open) {
        if (!busy) {
            setFailure('');
            setConfirming(open);
        }
    }

    async function changeStatus() {
        if (busy || !can(user, permissions.patientStatus))
            return;
        setBusy(true);
        setFailure('');
        try {
            const saved = await repository.setActive(Number(id), !active);
            query.setData(saved);
            setConfirming(false);
            toast({ title: saved.active ? 'Paciente reativado' : 'Paciente inativado' });
        }
        catch (error) {
            setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    return { id, patient: query.data, loading: query.firstLoad, error: query.error, reload: query.reload,
        active, showConfirm, confirming, changeStatus, busy, failure, history, visits, payments,
        canEdit: can(user, permissions.patientEdit), canChangeStatus: can(user, permissions.patientStatus),
        canSeePayments: can(user, permissions.patientPayments), canSchedule: can(user, permissions.appointmentCreate),
        canSeeAgenda: can(user, permissions.agendaRead) };
}

const masks = { cpf: maskCpf, phone: maskPhone, zipCode: maskCep };

export function usePatientFormViewModel() {
    const repository = useRepository('patient');
    const { user } = useAuth();
    const toast = useToast();
    const { id } = useParams();
    const [params] = useSearchParams();
    const editing = Boolean(id);
    const returnToBooking = !editing && Boolean(params.get('agendar')) && can(user, permissions.appointmentCreate);
    const query = useQuery(`patient-form:${id ?? 'new'}`, () => (editing ? repository.get(Number(id)) : Promise.resolve(null)));
    const [form, setForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const [dirty, setDirty] = useState(false);
    const cep = useCepLookup(repository.findAddress);
    const { confirmation, navigateAfterSave } = useUnsaved(dirty, busy);
    const current = form ?? (editing ? (query.data ? formFromPatient(query.data) : null) : emptyPatientForm());

    function bookingLink(patientId) {
        const search = new URLSearchParams([...params].filter(([key]) => ['data', 'hora', 'dentista'].includes(key)));
        if (patientId != null)
            search.set('paciente', patientId);
        return { pathname: '/agenda/nova', search: search.toString() };
    }

    // O ViaCEP preenche rua e bairro (sem apagar o que ele não souber); número e complemento ficam com a pessoa.
    function fillAddress(address) {
        setForm(found => ({ ...found, street: address.street || found.street, neighborhood: address.neighborhood || found.neighborhood }));
        setErrors(found => ({ ...found, street: undefined, neighborhood: undefined }));
    }

    function change(field, value) {
        const next = masks[field] ? masks[field](value) : value;
        setForm({ ...current, [field]: next });
        setErrors(found => ({ ...found, [field]: undefined }));
        setDirty(true);
        setFailure('');
        if (field === 'zipCode')
            cep.lookup(next, fillAddress);
    }

    async function submit() {
        const found = validatePatient(current);
        setErrors(found);
        if (Object.keys(found).length)
            return;
        setBusy(true);
        setFailure('');
        try {
            const saved = editing ? await repository.update(Number(id), current) : await repository.create(current);
            setDirty(false);
            toast({ title: editing ? 'Cadastro atualizado' : `${firstName(saved.name)} foi cadastrado(a)` });
            navigateAfterSave(returnToBooking ? bookingLink(saved.id) : `/pacientes/${saved.id}`);
        }
        catch (error) {
            const field = error.status === 422 ? fieldFromApiMessage(error.message) : null;
            if (field)
                setErrors(found => ({ ...found, [field]: error.message }));
            else
                setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    return {
        editing, loading: editing && query.firstLoad, error: query.error, reload: query.reload,
        form: current, errors, failure, busy, change, submit, cep, confirmation,
        backLink: editing ? `/pacientes/${id}` : returnToBooking ? bookingLink() : '/pacientes',
    };
}
