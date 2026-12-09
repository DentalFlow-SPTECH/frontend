import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { addDays, isoDate } from '../../../component/format.js';
import { useQuery } from '../../../component/use_query.js';
import { useToast } from '../../../component/ui/index.js';

export function useSystemPage() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const section = params.get('aba');
    return { allowed: user.accessLevel === 'ADMIN', active: ['audit', 'sessions'].includes(section) ? section : 'overview',
        changeTab: value => setParams({ aba: value }, { replace: true }) };
}

export function useSystemOverview() {
    const service = useRepository('system');
    const toast = useToast();
    const [hours, setHours] = useState('24');
    const [chosen, choose] = useState(null);
    const [confirmation, confirm] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const query = useQuery(`system:overview:${hours}`, () => service.overview(hours));
    const backups = useQuery('system:backups', service.backups);
    const status = backups.data?.restoreStatus;
    const restoring = status === 'PENDING' || status === 'RUNNING';
    const reloadBackups = backups.reload;
    useEffect(() => {
        const timer = setInterval(reloadBackups, restoring ? 3000 : 30000);
        return () => clearInterval(timer);
    }, [reloadBackups, restoring]);
    return { query, backups, hours, setHours, chosen, confirmation, confirm, busy, error, status, restoring,
        choose(name) { setError(null); confirm(''); choose(name); },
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
                reloadBackups();
                toast({ title: 'Restauração solicitada' });
            }
            catch (failure) { setError(failure); }
            finally { setBusy(false); }
        } };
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
