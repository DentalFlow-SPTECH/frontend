import { useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { brl, isoDate } from '../../../component/format.js';
import { useColumnPagination } from '../../../component/use_column_pagination.js';
import { usePagination } from '../../../component/use_pagination.js';
import { useQuery } from '../../../component/use_query.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { useToast } from '../../../component/ui/toast.jsx';
import { can, permissions } from '../../auth/model/permissions.js';
import { monthKey, monthParam } from '../../dashboard/model/dashboard_model.js';
import {
    availableClaimActions, claimActions, claimFormFrom, claimStatus, claimsLink, editableClaim,
    emptyClaimForm, validateClaim, validateEvent, visitLabel,
} from '../model/insurance_claim_model.js';

const idParam = value => /^[1-9][0-9]*$/.test(value ?? '') && Number.isSafeInteger(Number(value)) ? value : '';
const listColumns = [
    { label: 'Procedimento', value: item => item.claim.details.procedure },
    { label: 'Convênio', value: item => item.claim.details.operator },
    { label: 'Situação', value: item => claimStatus(item.claim).label },
    { label: 'Valor da cobrança', value: item => item.claim.details.amount, numeric: true, format: brl },
];

export function useInsuranceClaimsViewModel() {
    const repository = useRepository('insuranceClaim');
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const dentistId = idParam(params.get('dentista'));
    const period = monthParam(params.get('mes'));
    const month = monthKey(period);
    const scope = month + ':' + dentistId;
    const query = useQuery('insurance-claims:' + scope, () => repository.list({ ...period, dentistId: dentistId || undefined }));
    const records = query.data ?? [];
    const columns = useColumnPagination({ rows: records, columns: listColumns, size: 20, scope });
    return {
        ...query, columns, month, total: records.length, canCreate: can(user, permissions.claimCreate),
        newLink: claimsLink(month, dentistId, '/novo'),
        itemLink: id => claimsLink(month, dentistId, '/' + id, { page: idParam(params.get('pagina')) }),
        setMonth(value) {
            if (!value)
                return;
            setParams(current => {
                const next = new URLSearchParams(current);
                next.set('mes', value);
                next.delete('pagina');
                return next;
            });
        },
        clearDentist() {
            setParams({ mes: month });
        },
        dentistId,
    };
}

export function useInsuranceClaimFormViewModel() {
    const repository = useRepository('insuranceClaim');
    const toast = useToast();
    const { id } = useParams();
    const [params] = useSearchParams();
    const [chosenMonth, setChosenMonth] = useState('');
    const period = monthParam(chosenMonth || params.get('mes'));
    const month = monthKey(period);
    const dentistId = idParam(params.get('dentista'));
    const mapId = idParam(params.get('mapa'));
    const editing = Boolean(id);
    const [visitId, setVisitId] = useState('');
    const [draft, setDraft] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);

    const details = useQuery('insurance-claim-form:' + id, () => editing ? repository.get(id) : null);
    const eligible = useQuery('eligible-claims:' + [editing, month, dentistId, mapId].join(':'), () => editing ? []
        : repository.eligible({ ...period, dentistId: dentistId || undefined, mapId: mapId || undefined }));
    const item = details.data?.item;
    const activeDraft = draft && draft.id === id ? draft.values : null;
    const form = editing && !item ? null : activeDraft ?? (editing ? claimFormFrom(item.claim.details) : emptyClaimForm());
    const visits = eligible.data ?? [];
    const visit = editing ? item?.visit : visits.find(entry => String(entry.id) === visitId);
    const { confirmation, navigateAfterSave } = useUnsaved(Boolean(activeDraft || visitId), busy);
    const linkOptions = { page: idParam(params.get('pagina')) };
    const backLink = claimsLink(month, dentistId, editing ? '/' + id : '', linkOptions);
    const blocked = editing && item && !editableClaim(item.claim.status);

    function change(field, value) {
        setDraft({ id, values: { ...form, [field]: value } });
        setErrors(current => ({ ...current, [field]: undefined }));
        setFailure('');
    }

    async function submit() {
        if (submitting.current || blocked)
            return;
        const found = validateClaim(form, Boolean(visit), !visit?.procedure);
        setErrors(found);
        if (Object.keys(found).length)
            return;
        submitting.current = true;
        setBusy(true);
        setFailure('');
        try {
            const result = editing ? await repository.update(id, item.claim.version, form) : await repository.create(visit.id, form);
            toast({ title: editing ? 'Cobrança atualizada' : 'Cobrança registrada' });
            navigateAfterSave(claimsLink(result.item.visit.date.slice(0, 7), dentistId, '/' + result.item.claim.id, linkOptions));
        }
        catch (error) {
            setFailure(error.message);
        }
        finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    return {
        form, errors, failure, busy, confirmation, submit, change, editing, blocked, backLink, month, mapId, visitId, visit,
        loading: editing ? details.firstLoad : false, error: details.error, reload: details.reload,
        eligible, options: visits.map(entry => ({ value: String(entry.id), label: visitLabel(entry), detail: entry.dentistName })),
        chooseVisit(value) {
            setVisitId(value);
            setErrors(current => ({ ...current, visit: undefined }));
        },
        setMonth(value) {
            if (value) {
                setChosenMonth(value);
                setVisitId('');
            }
        },
    };
}

export function useInsuranceClaimViewModel() {
    const repository = useRepository('insuranceClaim');
    const { user } = useAuth();
    const toast = useToast();
    const { id } = useParams();
    const [params] = useSearchParams();
    const query = useQuery('insurance-claim:' + id, () => repository.get(id));
    const item = query.data?.item;
    const claim = item?.claim;
    const history = usePagination(query.data?.history ?? [], 10, 'historico');
    const [selected, setSelected] = useState(null);
    const [eventForm, setEventForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const canUpdate = can(user, permissions.claimUpdate);
    const actions = canUpdate ? availableClaimActions(claim?.status) : [];
    const canSend = Boolean(claim?.details.guide && claim.details.amount != null);
    const activeAction = selected && selected.id === id ? selected.action : null;
    const month = monthKey(monthParam(params.get('mes') ?? item?.visit.date.slice(0, 7)));
    const dentistId = idParam(params.get('dentista'));
    const linkOptions = { page: idParam(params.get('pagina')) };
    return {
        ...query, item, claim, history, actions, canSend, canEdit: canUpdate && editableClaim(claim?.status),
        backLink: claimsLink(month, dentistId, '', linkOptions), editLink: claimsLink(month, dentistId, '/' + id + '/editar', linkOptions),
        eventForm, activeAction, errors, failure, busy,
        choose(action) {
            if (busy)
                return;
            setSelected(action ? { id, action } : null);
            setEventForm(action ? { amount: '', note: '', date: isoDate(new Date()) } : null);
            setErrors({});
            setFailure('');
        },
        change(field, value) {
            setEventForm(current => ({ ...current, [field]: value }));
            setErrors(current => ({ ...current, [field]: undefined }));
        },
        async submitEvent() {
            if (submitting.current || !actions.includes(activeAction))
                return;
            const found = validateEvent(activeAction, eventForm, claim);
            setErrors(found);
            if (Object.keys(found).length)
                return;
            submitting.current = true;
            setBusy(true);
            setFailure('');
            try {
                const result = await repository.record(id, claim.version, activeAction, eventForm);
                query.setData(result);
                history.setPage(1);
                setSelected(null);
                toast({ title: claimActions[activeAction].done });
            }
            catch (error) {
                setFailure(error.message);
            }
            finally {
                submitting.current = false;
                setBusy(false);
            }
        },
    };
}
