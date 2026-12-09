import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { firstName, monthName, parseDate } from '../../../component/format.js';
import { firstDashboardYear, monthKey, monthParam, pendingItems, shiftMonth, subtitleFor } from '../model/dashboard_model.js';
import { can, permissions } from '../../auth/model/permissions.js';

const pendingPermissions = { maps: permissions.mapRead, vouchers: permissions.mapRead, appointments: permissions.agendaRead, stock: permissions.inventoryRead };

export function useDashboardViewModel() {
    const repository = useRepository('dashboard');
    const claimsRepository = useRepository('insuranceClaim');
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const period = monthParam(params.get('mes'));
    const rawDentistId = params.get('dentista') ?? '';
    const dentistId = /^[1-9][0-9]*$/.test(rawDentistId) && Number.isSafeInteger(Number(rawDentistId)) ? rawDentistId : '';
    const selectedMonth = monthKey(period);
    const query = useQuery('overview:' + selectedMonth + ':' + dentistId, () => repository.overview({ ...period, dentistId }));
    const lookup = useQuery('overview-dentists', () => repository.dentists());
    const backup = useQuery(`backup-status:${user?.clinicId}`, () => user?.clinicOwner ? repository.backupStatus() : null);
    const canSeeClaims = can(user, permissions.claimRead);
    const claims = useQuery('overview-claims:' + [selectedMonth, dentistId, canSeeClaims].join(':'),
        () => canSeeClaims ? claimsRepository.summary({ ...period, dentistId: dentistId || undefined }) : null);
    const overview = query.data;
    const currentPeriod = monthParam(null, overview?.today ? parseDate(overview.today) : new Date());

    function setFilter(name, value) {
        const next = new URLSearchParams(params);
        if (value)
            next.set(name, value);
        else
            next.delete(name);
        setParams(next, { preventScrollReset: true });
    }

    return {
        title: 'Painel de ' + monthName(period.month),
        subtitle: overview ? subtitleFor(overview) : '',
        periodLabel: monthName(period.month) + ' de ' + period.year,
        loading: query.loading, error: query.error, reload: query.reload,
        overview, claims, canSeeClaims, selectedMonth,
        backupFailed: Boolean(backup.data?.failed),
        pending: overview ? pendingItems(overview.pending, dentistId).filter(item => can(user, pendingPermissions[item.type])) : [],
        canSeeMaps: can(user, permissions.mapRead),
        lastMonth: overview?.lastMonthWithData && monthKey(overview.lastMonthWithData) !== selectedMonth ? overview.lastMonthWithData : null,
        jumpToMonth: month => setFilter('mes', monthKey(month)),
        dentistId,
        dentistOptions: [{ value: '', label: 'Toda a clínica' }, ...(lookup.data ?? []).map(dentist => ({
            value: String(dentist.id), label: firstName(dentist.name), avatar: dentist.name,
        }))],
        lookupError: lookup.error,
        reloadDentists: lookup.reload,
        setDentist: value => setFilter('dentista', value),
        previous: () => setFilter('mes', shiftMonth(period, -1)),
        next: () => setFilter('mes', shiftMonth(period, 1)),
        canGoPrevious: selectedMonth > firstDashboardYear + '-01',
        canGoNext: selectedMonth < monthKey(currentPeriod),
    };
}

export function useDashboardRecallViewModel() {
    const repository = useRepository('dashboard');
    const [page, setPage] = useState(1);
    const size = 20;
    const offset = (page - 1) * size;
    const query = useQuery('overview-recall:' + page, () => repository.recall(offset, size));
    const total = query.data?.total ?? 0;
    return {
        ...query,
        patients: query.data?.patients ?? [],
        pager: { page, setPage, total, pageCount: Math.ceil(total / size), from: offset + 1, to: Math.min(offset + size, total) },
    };
}
