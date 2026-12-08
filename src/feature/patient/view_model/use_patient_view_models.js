import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { usePagination } from '../../../component/use_pagination.js';
import { useCepLookup } from '../../../component/use_cep_lookup.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { useToast } from '../../../component/ui/index.js';
import { firstName, maskCep, maskCpf, maskPhone } from '../../../component/format.js';
import { emptyPatientForm, fieldFromApiMessage, formFromPatient, groupByLetter, searchPatients, validatePatient } from '../model/patient_model.js';
import { isDentist } from '../../auth/model/auth_model.js';

const pageSize = 20;

export function usePatientListViewModel() {
    const repository = useRepository('patient');
    const [params, setParams] = useSearchParams();
    const term = params.get('busca') ?? '';
    const query = useQuery('patients', () => repository.list());
    const results = searchPatients(query.data ?? [], term);
    const pager = usePagination(results, pageSize);
    return {
        loading: query.firstLoad, error: query.error, reload: query.reload,
        total: query.data?.length ?? 0, term, count: results.length,
        groups: groupByLetter(pager.items), pager,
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
        if (busy)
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
        active, showConfirm, confirming, changeStatus, busy, failure, history, visits, payments, canSeePayments: isDentist(user) };
}

const masks = { cpf: maskCpf, phone: maskPhone, zipCode: maskCep };

export function usePatientFormViewModel() {
    const repository = useRepository('patient');
    const toast = useToast();
    const navigate = useNavigate();
    const { id } = useParams();
    const [params] = useSearchParams();
    const editing = Boolean(id);
    const query = useQuery(`patient-form:${id ?? 'new'}`, () => (editing ? repository.get(Number(id)) : Promise.resolve(null)));
    const [form, setForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const [dirty, setDirty] = useState(false);
    const cep = useCepLookup(repository.findAddress);
    useUnsaved(dirty && !busy);
    const current = form ?? (editing ? (query.data ? formFromPatient(query.data) : null) : emptyPatientForm());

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
            navigate(!editing && params.get('agendar') ? `/agenda/nova?paciente=${saved.id}` : `/pacientes/${saved.id}`, { replace: true });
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
        form: current, errors, failure, busy, change, submit, cep,
        backLink: editing ? `/pacientes/${id}` : params.get('agendar') ? '/agenda/nova' : '/pacientes',
    };
}
