import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { firstName, monthName, parseDate } from '../../../component/format.js';
import { firstDashboardYear, heatMap, monthKey, monthParam, pendingItems, shiftMonth } from '../model/dashboard_model.js';
import { can, permissions } from '../../auth/model/permissions.js';

export const pendingPermissions = { maps: permissions.mapRead, vouchers: permissions.mapRead, appointments: permissions.agendaRead, stock: permissions.inventoryRead };

const pages = {
    painel: { title: 'Painel', subtitle: 'atendimentos, pacientes e equipe' },
    financeiro: { title: 'Financeiro', subtitle: 'quanto entrou, quanto saiu e quanto sobrou' },
};

const lastDay = ({ year, month }) => new Date(year, month, 0).getDate();

// Painel e Financeiro compartilham o mês, o filtro de dentista e a mesma visão geral da API.
// O Painel busca também a agenda do mês (mapa de calor); o Financeiro, o resumo de convênios.
export function useDashboardViewModel(kind = 'painel') {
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
    const canSeeClaims = kind === 'financeiro' && can(user, permissions.claimRead);
    const claims = useQuery('overview-claims:' + [selectedMonth, dentistId, canSeeClaims].join(':'),
        () => canSeeClaims ? claimsRepository.summary({ ...period, dentistId: dentistId || undefined }) : null);
    const wantsAgenda = kind === 'painel' && can(user, permissions.agendaRead);
    const month = String(period.month).padStart(2, '0');
    const agenda = useQuery('overview-agenda:' + [selectedMonth, dentistId, wantsAgenda].join(':'), () => wantsAgenda
        ? repository.appointments({ from: `${period.year}-${month}-01`, to: `${period.year}-${month}-${lastDay(period)}`, dentistId }) : null);
    const overview = query.data;
    const currentPeriod = monthParam(null, overview?.today ? parseDate(overview.today) : new Date());
    const dentists = lookup.data ?? [];

    function setFilter(name, value) {
        const next = new URLSearchParams(params);
        if (value)
            next.set(name, value);
        else
            next.delete(name);
        setParams(next, { preventScrollReset: true });
    }

    return {
        title: pages[kind].title,
        subtitle: monthName(period.month).replace(/^./, letter => letter.toLocaleUpperCase('pt-BR')) + ' de ' + period.year + ' · ' + pages[kind].subtitle,
        periodLabel: monthName(period.month) + ' de ' + period.year,
        loading: query.loading, error: query.error, reload: query.reload,
        overview, claims, canSeeClaims, selectedMonth,
        heat: wantsAgenda ? { ...agenda, map: agenda.data ? heatMap(agenda.data, period.month) : null } : null,
        dentistName: dentists.find(dentist => String(dentist.id) === dentistId)?.name ?? (dentistId ? 'o dentista' : null),
        canSeeMaps: can(user, permissions.mapRead),
        lastMonth: overview?.lastMonthWithData && monthKey(overview.lastMonthWithData) !== selectedMonth ? overview.lastMonthWithData : null,
        jumpToMonth: month => setFilter('mes', monthKey(month)),
        dentistId,
        dentistOptions: [{ value: '', label: 'Toda a clínica' }, ...dentists.map(dentist => ({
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

// Faixa "Para resolver" do Início: pendências da operação, cobranças de convênio dos dois últimos meses,
// pacientes para chamar de volta e a cópia de segurança. Só aparece para quem vê o Painel.
export function useTodoViewModel() {
    const repository = useRepository('dashboard');
    const claimsRepository = useRepository('insuranceClaim');
    const { user, clinicSelection } = useAuth();
    const enabled = can(user, permissions.dashboardRead) && clinicSelection !== 'all';
    const period = monthParam(null);
    const before = monthParam(shiftMonth(period, -1));
    const overview = useQuery('todo-overview:' + monthKey(period) + ':' + enabled, () => enabled ? repository.overview(period) : null);
    const canSeeClaims = enabled && can(user, permissions.claimRead);
    const claims = useQuery('todo-claims:' + monthKey(period) + ':' + canSeeClaims, async () => canSeeClaims
        ? Promise.all([before, period].map(async month => ({ month, summary: await claimsRepository.summary(month) }))) : []);
    const backup = useQuery(`todo-backup:${user?.clinicId}:${enabled}`, () => enabled && user?.clinicOwner ? repository.backupStatus() : null);
    const [open, setOpen] = useState(false);
    const [recallOpen, setRecallOpen] = useState(false);
    const data = overview.data;
    const items = data ? pendingItems(data.pending, '').filter(item => can(user, pendingPermissions[item.type])) : [];
    for (const { month, summary } of claims.data ?? []) {
        const denied = summary?.totals?.openDenials?.count ?? 0;
        const documents = summary?.totals?.documents?.count ?? 0;
        const link = '/convenios?mes=' + monthKey(month);
        if (denied > 0)
            items.push({ type: 'claims', title: `${denied} ${denied === 1 ? 'cobrança recusada' : 'cobranças recusadas'} em ${monthName(month.month)}`, to: link });
        if (documents > 0)
            items.push({ type: 'documents', title: `${documents} ${documents === 1 ? 'comprovante' : 'comprovantes'} de ${monthName(month.month)} para enviar`, to: link });
    }
    const recall = data?.recall?.total ?? 0;
    return {
        enabled, items, recall, open, setOpen, recallOpen, setRecallOpen,
        backupFailed: Boolean(backup.data?.failed),
        count: items.length + (recall > 0 ? 1 : 0) + (backup.data?.failed ? 1 : 0),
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
