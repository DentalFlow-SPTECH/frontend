import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { useColumnPagination } from '../../../component/use_column_pagination.js';
import { useCepLookup } from '../../../component/use_cep_lookup.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { useToast } from '../../../component/ui/index.js';
import { brl, maskCep, maskCnpj, maskPhone, normalizeText } from '../../../component/format.js';
import { roleLabel } from '../../auth/model/auth_model.js';
import { can, permissions } from '../../auth/model/permissions.js';
import {
    emptyClinicForm, emptyDentistForm, emptyProcedureForm, emptyUserForm, formFromClinic, formFromDentist, formFromProcedure, formFromUser,
    validateClinic, validateDentist, validateProcedure, validateUser,
} from '../model/clinic_model.js';

export function useClinicHubViewModel() {
    const repository = useRepository('clinic');
    const { user } = useAuth();
    const query = useQuery('clinic-hub', () => Promise.all([repository.clinic(), repository.dentists(), repository.procedures()])
        .then(([clinic, dentists, procedures]) => ({ clinic, dentists, procedures })));
    return { canEdit: can(user, permissions.clinicEdit), canManageUsers: can(user, permissions.manageUsers),
        canManageClinics: user.clinics?.some(clinic => clinic.owner),
        data: query.data, loading: query.firstLoad, error: query.error, reload: query.reload };
}

const catalogPageSize = 20;
const catalogColumns = {
    dentists: [
        { label: 'Dentista', value: item => item.name },
        { label: 'Celular', value: item => item.phone, format: maskPhone },
    ],
    procedures: [
        { label: 'Procedimento', value: item => item.name },
        { label: 'Preço', value: item => item.price == null ? null : Number(item.price), numeric: true, format: brl },
    ],
};
const userColumns = [
    { label: 'Usuário', value: user => user.name },
    { label: 'Perfil', value: user => user.accessLevel, format: roleLabel },
    { label: 'Situação', value: user => user.active ? 'Ativo' : 'Inativo' },
];

export function useCatalogViewModel(kind) {
    const repository = useRepository('clinic');
    const { user } = useAuth();
    const [term, setTerm] = useState('');
    const query = useQuery(`catalog:${kind}`, () => (kind === 'dentists' ? repository.dentists() : repository.procedures()));
    const text = normalizeText(term);
    const records = query.data ?? [];
    const items = [...records].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
        .filter(item => !text || normalizeText(`${item.name} ${item.cro ?? ''} ${item.specialty ?? ''}`).includes(text));
    const columns = useColumnPagination({ rows: items, source: records, columns: catalogColumns[kind], size: catalogPageSize, scope: kind });
    const { pager } = columns;
    return {
        canCreate: can(user, kind === 'dentists' ? permissions.dentistCreate : permissions.procedureCreate),
        canEdit: can(user, kind === 'dentists' ? permissions.dentistEdit : permissions.procedureEdit),
        canOpenDentist: dentist => user.clinicOwner || user.dentistId === dentist.id || user.accessLevel === 'RECEPCIONISTA',
        items: pager.items, pager, columns, total: records.length, term,
        setTerm: value => { setTerm(value); pager.setPage(1); },
        loading: query.firstLoad, error: query.error, reload: query.reload,
    };
}

// Formulário genérico de cadastro: carrega (na edição), valida, envia e mostra o erro da API no campo certo.
function useEntityForm({ key, load, empty, fromEntity, validate, save, masks = {}, done, apiField = () => null }) {
    const toast = useToast();
    const query = useQuery(key, load);
    const [form, setForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const [dirty, setDirty] = useState(false);
    const { confirmation, navigateAfterSave } = useUnsaved(dirty, busy);
    const current = form ?? (query.data === undefined ? null : query.data ? fromEntity(query.data) : empty());
    function change(field, value) {
        setForm({ ...current, [field]: masks[field] ? masks[field](value) : value });
        setErrors(found => ({ ...found, [field]: undefined }));
        setFailure('');
        setDirty(true);
    }
    // Atualiza vários campos de uma vez a partir do estado mais recente (ex.: resposta do CEP que chega depois).
    function patch(values) {
        setForm(found => ({ ...(found ?? current), ...values }));
        setErrors(found => ({ ...found, ...Object.fromEntries(Object.keys(values).map(key => [key, undefined])) }));
    }
    async function submit() {
        if (busy)
            return;
        const found = validate(current);
        setErrors(found);
        if (Object.keys(found).length)
            return;
        setBusy(true);
        setFailure('');
        try {
            const saved = await save(current);
            setDirty(false);
            const { message, to } = done(saved, current);
            toast({ title: message });
            navigateAfterSave(to);
        }
        catch (error) {
            const field = error.status === 422 ? apiField(error.message) : null;
            if (field)
                setErrors(list => ({ ...list, [field]: error.message }));
            else
                setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }
    return { form: current, errors, failure, busy, change, patch, submit, loading: query.firstLoad, error: query.error, reload: query.reload, dirty, confirmation };
}

export function useClinicFormViewModel(creating = false) {
    const repository = useRepository('clinic');
    const auth = useRepository('auth');
    const cep = useCepLookup(repository.findAddress);
    const vm = useEntityForm({
        key: creating ? 'clinic-form:new' : 'clinic-form', load: () => creating ? null : repository.clinic(), empty: emptyClinicForm, fromEntity: formFromClinic, validate: validateClinic,
        async save(form) {
            if (!creating)
                return repository.updateClinic(form);
            const saved = await repository.createClinic(form);
            await auth.refreshUser().catch(() => {});
            return saved;
        },
        masks: { cnpj: maskCnpj, phone: maskPhone, zipCode: maskCep, state: value => value.toUpperCase().slice(0, 2) },
        done: () => creating ? { message: 'Clínica cadastrada', to: '/clinicas' } : { message: 'Dados da clínica atualizados', to: '/clinica' },
        apiField: message => (normalizeText(message).includes('cnpj') ? 'cnpj' : null),
    });
    // Com o CEP completo, o ViaCEP preenche rua, bairro, cidade e UF; número e complemento ficam com a pessoa.
    const fillAddress = address => vm.patch(Object.fromEntries(Object.entries({ street: address.street, neighborhood: address.neighborhood, city: address.city, state: address.state }).filter(([, value]) => value)));
    return {
        ...vm, cep,
        change(field, value) {
            vm.change(field, value);
            if (field === 'zipCode')
                cep.lookup(value, fillAddress);
        },
    };
}

export function useDentistFormViewModel() {
    const repository = useRepository('clinic');
    const { id } = useParams();
    const vm = useEntityForm({
        key: `dentist-form:${id ?? 'new'}`, load: () => (id ? repository.dentist(Number(id)) : Promise.resolve(null)), empty: emptyDentistForm, fromEntity: formFromDentist,
        validate: validateDentist, save: form => repository.saveDentist(id ? Number(id) : null, form), masks: { phone: maskPhone },
        done: saved => ({ message: id ? 'Dentista atualizado' : `${saved.name} foi cadastrado(a)`, to: '/clinica/dentistas' }),
        apiField: message => (normalizeText(message).includes('cro') ? 'cro' : null),
    });
    return { ...vm, editing: Boolean(id) };
}

export function useProcedureFormViewModel() {
    const repository = useRepository('clinic');
    const { id } = useParams();
    const vm = useEntityForm({
        key: `procedure-form:${id ?? 'new'}`, load: () => (id ? repository.procedure(Number(id)) : Promise.resolve(null)), empty: emptyProcedureForm, fromEntity: formFromProcedure,
        validate: validateProcedure, save: form => repository.saveProcedure(id ? Number(id) : null, form),
        done: saved => ({ message: id ? 'Procedimento atualizado' : `${saved.name} foi cadastrado`, to: '/clinica/procedimentos' }),
    });
    return { ...vm, editing: Boolean(id) };
}

export function useUserFormViewModel() {
    const repository = useRepository('clinic');
    const { id } = useParams();
    const editing = Boolean(id);
    const dentists = useQuery('user-form-dentists', () => repository.dentists());
    const [showPassword, setShowPassword] = useState(false);
    const vm = useEntityForm({
        key: 'user-form:' + (id ?? 'new'),
        async load() {
            if (!editing)
                return null;
            const users = await repository.users();
            const profile = users.find(item => String(item.id) === id);
            if (!profile)
                throw new Error('Este acesso não foi encontrado na clínica.');
            return profile;
        },
        empty: emptyUserForm, fromEntity: formFromUser, validate: form => validateUser(form, editing),
        save: form => editing ? repository.updateUser(Number(id), form) : repository.createUser(form),
        done: (_, form) => ({ message: editing ? 'Perfil de acesso atualizado' : 'Acesso de ' + form.name.split(' ')[0] + ' criado', to: '/clinica/usuarios' }),
        apiField: message => {
            const text = normalizeText(message);
            return text.includes('senha') && !editing ? 'password' : text.includes('login') && !editing ? 'login' : text.includes('dentista vinculado') ? 'dentistId' : null;
        },
    });
    return {
        ...vm, editing, showPassword, togglePassword: () => setShowPassword(value => !value),
        dentistOptions: (dentists.data ?? []).map(dentist => ({ value: String(dentist.id), label: dentist.name, detail: dentist.cro, avatar: dentist.name })),
    };
}

export function useUserListViewModel() {
    const repository = useRepository('clinic');
    const { user } = useAuth();
    const toast = useToast();
    const query = useQuery('clinic-users', () => repository.users());
    const records = query.data ?? [];
    const columns = useColumnPagination({ rows: records, columns: userColumns, size: catalogPageSize });
    const [target, setTarget] = useState(null);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');

    function select(target) {
        setFailure('');
        setTarget(target);
    }

    async function confirm() {
        if (!target || busy)
            return;
        setBusy(true);
        setFailure('');
        try {
            const saved = await repository.setUserActive(target.id, !target.active);
            query.setData(users => users.map(user => user.id === saved.id ? saved : user));
            setTarget(null);
            toast({ title: saved.active ? 'Acesso reativado' : 'Acesso desativado' });
        }
        catch (error) {
            setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    return { pager: columns.pager, columns, total: records.length, self: user?.id, canReadClinic: can(user, permissions.clinicRead), loading: query.firstLoad,
        error: query.error, reload: query.reload, target, select, busy, failure, confirm };
}
