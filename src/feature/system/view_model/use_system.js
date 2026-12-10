import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { addDays, isoDate } from '../../../component/format.js';
import { useQuery } from '../../../component/use_query.js';
import { useToast } from '../../../component/ui/index.js';

const sectionIds = { suporte: 'support', copias: 'backups', auditoria: 'audit', sessoes: 'sessions' };

export function useSystemPage() {
    const { user } = useAuth();
    const service = useRepository('system');
    const [params, setParams] = useSearchParams();
    const section = sectionIds[params.get('aba')] ?? (Object.values(sectionIds).includes(params.get('aba')) ? params.get('aba') : 'overview');
    const allowed = user.accessLevel === 'ADMIN';
    // Pedidos que esperam a equipe: novos e os que a clínica respondeu.
    const queue = useQuery(allowed ? 'system:support:count' : 'system:support:none', () => allowed ? service.supportQueue('ABERTO') : null);
    const counts = queue.data?.counts ?? {};
    return { allowed, active: section, waiting: (counts.ABERTO ?? 0) + (counts.EM_ANDAMENTO ?? 0), reloadCount: queue.reload,
        changeTab: value => setParams({ aba: Object.keys(sectionIds).find(key => sectionIds[key] === value) ?? 'visao-geral' }, { replace: true }) };
}

export function useSystemSupport(onChange) {
    const service = useRepository('system');
    const toast = useToast();
    const [status, setStatus] = useState('ABERTO');
    const [chosen, choose] = useState(null);
    const [reply, setReply] = useState('');
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState(null);
    const queue = useQuery(`system:support:${status}`, () => service.supportQueue(status), { keepPrevious: true });
    const items = queue.data?.items ?? [];
    const selected = items.some(item => item.id === chosen) ? chosen : items[0]?.id ?? null;
    const detail = useQuery(`system:support:ticket:${selected}`, () => selected ? service.supportTicket(selected) : null);
    async function act(kind, run, title) {
        setBusy(kind);
        setError(null);
        try {
            await run();
            setReply('');
            queue.reload();
            detail.reload();
            onChange?.();
            toast({ title });
        }
        catch (failure) { setError(failure.message); }
        finally { setBusy(null); }
    }
    return { status, queue, items, selected, detail, reply, busy, error,
        setStatus: value => { setStatus(value); choose(null); setError(null); },
        choose: id => { choose(id); setReply(''); setError(null); },
        setReply: value => { setReply(value); setError(null); },
        send() {
            if (!reply.trim())
                return setError('Escreva a resposta para a clínica.');
            return act('reply', () => service.supportReply(selected, reply), 'Resposta enviada para a clínica');
        },
        resolve: () => act('resolve', () => service.supportResolve(selected), 'Pedido marcado como resolvido') };
}

export function useSystemBackups() {
    const service = useRepository('system');
    const toast = useToast();
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [requesting, setRequesting] = useState(false);
    const [formError, setFormError] = useState(null);
    const [chosen, choose] = useState(null);
    const [confirmation, confirm] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const backups = useQuery('system:backups', service.backups);
    const data = backups.data;
    const status = data?.restoreStatus;
    const restoring = status === 'PENDING' || status === 'RUNNING';
    const rehearsing = data?.rehearsalStatus === 'PENDING' || data?.rehearsalStatus === 'RUNNING';
    const reload = backups.reload;
    useEffect(() => {
        const timer = setInterval(reload, restoring || rehearsing ? 3000 : 30000);
        return () => clearInterval(timer);
    }, [reload, restoring, rehearsing]);
    const values = form ?? data?.schedule;
    return { backups, data, values, saving, requesting, formError, chosen, confirmation, busy, error, status, restoring, rehearsing,
        change: (key, value) => { setFormError(null); setForm({ ...values, [key]: value }); },
        async save(problemOf) {
            const problem = problemOf(values);
            if (problem)
                return setFormError(problem);
            setSaving(true);
            setFormError(null);
            try {
                await service.saveSchedule({ ...values, rehearsalDay: Number(values.rehearsalDay), keepDaily: Number(values.keepDaily), keepWeekly: Number(values.keepWeekly) });
                setForm(null);
                reload();
                toast({ title: 'Agenda das cópias salva', description: 'O serviço de cópias segue a nova agenda a partir de agora.' });
            }
            catch (failure) { setFormError(failure.message); }
            finally { setSaving(false); }
        },
        async rehearse() {
            setRequesting(true);
            setFormError(null);
            try {
                await service.rehearse();
                reload();
                toast({ title: 'Ensaio de restauração pedido', description: 'O resultado aparece no histórico em alguns minutos.' });
            }
            catch (failure) { setFormError(failure.message); }
            finally { setRequesting(false); }
        },
        choose(name) { setError(null); confirm(''); choose(name); },
        confirm,
        async download(name, save) {
            setError(null);
            try { save(await service.download(name), name); }
            catch (failure) { setError(failure); }
        },
        async restore() {
            setError(null);
            setBusy(true);
            try {
                await service.restore(chosen, confirmation);
                choose(null);
                reload();
                toast({ title: 'Restauração solicitada' });
            }
            catch (failure) { setError(failure); }
            finally { setBusy(false); }
        } };
}

export function useSystemOverview() {
    const service = useRepository('system');
    const [hours, setHours] = useState('24');
    const query = useQuery(`system:overview:${hours}`, () => service.overview(hours));
    const backups = useQuery('system:backups', service.backups);
    return { query, backups, hours, setHours };
}

export function useSystemAudit() {
    const service = useRepository('system');
    const today = isoDate(new Date());
    const [form, change] = useState({ from: addDays(today, -6), to: today, person: null });
    const [filters, apply] = useState(form);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(0);
    const query = useQuery(`audit:${JSON.stringify(filters)}:${page}`, () => service.audit({ ...filters, offset: page * 20 }));
    const people = useQuery(`audit-people:${search}`, () => search.trim() ? service.people(search) : []);
    return { query, people, form, page, setPage, setSearch,
        change: (key, value) => change({ ...form, [key]: value }),
        apply: () => { setPage(0); apply(form); } };
}

export function useSystemSessions() {
    const service = useRepository('system');
    const toast = useToast();
    const [page, setPage] = useState(0);
    const [chosen, choose] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const query = useQuery(`system:sessions:${page}`, () => service.sessions(page * 20));
    return { page, setPage, query, chosen, busy, error,
        choose: value => { setError(null); choose(value); },
        async revoke() {
            setBusy(true);
            setError(null);
            try {
                await service.closeSessions(chosen.userId);
                choose(null);
                query.reload();
                toast({ title: 'Sessões encerradas' });
            }
            catch (failure) { setError(failure); }
            finally { setBusy(false); }
        } };
}
