import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { isoDate } from '../../../component/format.js';
import { useQuery } from '../../../component/use_query.js';
import { useToast } from '../../../component/ui/index.js';

export function useManagedClinics() {
    const { user } = useAuth();
    return (user.clinics ?? []).filter(clinic => clinic.owner);
}

export function useClinicMemberships() {
    const { id } = useParams();
    const clinic = useManagedClinics().find(item => String(item.id) === id);
    const repository = useRepository('clinic');
    const toast = useToast();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(0);
    const [selection, selectMember] = useState(null);
    const [dentist, setDentist] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const query = useQuery(`${id}:${search}:${page}`, () => clinic ? repository.members(id, { search, offset: page * 20 }) : null);
    const dentists = useQuery(`${id}:dentists`, () => clinic ? repository.clinicDentists(id) : []);
    return { clinic, search, page, setPage, selection, busy, error, query, dentists, dentist, setDentist,
        changeSearch: value => { setSearch(value); setPage(0); },
        select(member, action) {
            setError(null);
            selectMember(member ? { member, action } : null);
            setDentist(member?.dentistId ?? null);
        },
        async save() {
            setBusy(true);
            setError(null);
            try {
                if (selection.action === 'revoke') {
                    await repository.revoke(id, selection.member.id);
                    toast({ title: 'Acesso removido' });
                }
                else {
                    await repository.grant(id, selection.member.id, dentist);
                    toast({ title: 'Acesso atualizado' });
                }
                selectMember(null);
                query.reload();
            }
            catch (failure) { setError(failure); }
            finally { setBusy(false); }
        } };
}

export function useAllClinics(kind) {
    const repository = useRepository('clinic');
    const [period, setPeriod] = useState(() => isoDate(new Date()).slice(0, 7));
    const [year, month] = period.split('-').map(Number);
    const dashboard = kind === 'dashboard';
    const query = useQuery(`all:${kind}:${period}`, () => dashboard ? repository.dashboards(year, month) : repository.claims(year, month));
    const backup = useQuery(`backup-status:all:${dashboard}`, () => dashboard ? repository.backupStatus() : null);
    return { query, backup, period, setPeriod, dashboard };
}
