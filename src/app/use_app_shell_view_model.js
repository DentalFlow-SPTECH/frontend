import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CalendarDays, ChartColumn, ClipboardList, Package, Receipt, Sun, Users } from 'lucide-react';
import { useAuth, useRepository } from './app_provider.jsx';
import { roleLabel } from '../feature/auth/model/auth_model.js';
import { can, permissions } from '../feature/auth/model/permissions.js';

const navigation = [
    { to: '/hoje', label: 'Hoje', icon: Sun, tab: true },
    { to: '/agenda', label: 'Agenda', icon: CalendarDays, tab: true, permission: permissions.agendaRead },
    { to: '/pacientes', label: 'Pacientes', icon: Users, tab: true, permission: permissions.patientRead },
    { to: '/painel', label: 'Painel', icon: ChartColumn, permission: permissions.dashboardRead, hint: 'Resultado do mês' },
    { to: '/convenios', label: 'Convênios', icon: Receipt, permission: permissions.claimRead, hint: 'Cobranças, comprovantes e glosas' },
    { to: '/mapa', label: 'Mapa do dia', icon: ClipboardList, permission: permissions.mapRead, hint: 'Atendimentos, valores e fechamento' },
    { to: '/estoque', label: 'Estoque', icon: Package, permission: permissions.inventoryRead, hint: 'Materiais e equipamentos' },
    { to: '/clinica', label: 'Clínica', icon: Building2, permission: permissions.clinicRead, hint: 'Dados, dentistas e procedimentos' },
];

export function useAppShellViewModel() {
    const { user } = useAuth();
    const repository = useRepository('auth');
    const navigate = useNavigate();
    const [moreOpen, setMoreOpen] = useState(false);
    const items = navigation.filter(item => !item.permission || can(user, item.permission));
    if (can(user, permissions.manageUsers) && !can(user, permissions.clinicRead))
        items.push({ to: '/clinica/usuarios', label: 'Acessos', icon: Users, hint: 'Usuários e permissões da clínica' });
    // Inatividade: cada toque ou tecla renova a sessão; após 30 min sem uso, o próximo toque
    // (ou a checagem periódica) encerra e a proteção de rota leva a Entrar com o aviso.
    useEffect(() => {
        const onActivity = event => {
            if (!repository.activity()) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        window.addEventListener('pointerdown', onActivity, true);
        window.addEventListener('keydown', onActivity, true);
        const timer = setInterval(() => repository.checkIdle(), 30000);
        return () => {
            window.removeEventListener('pointerdown', onActivity, true);
            window.removeEventListener('keydown', onActivity, true);
            clearInterval(timer);
        };
    }, [repository]);
    return {
        user,
        role: roleLabel(user?.accessLevel),
        tabs: items.filter(item => item.tab),
        more: items.filter(item => !item.tab),
        moreOpen,
        setMoreOpen,
        signOut() {
            setMoreOpen(false);
            navigate('/sair', { replace: true, state: { signOut: true } });
        },
    };
}
