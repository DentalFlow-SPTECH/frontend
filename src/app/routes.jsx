import { lazy } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { AppShell, NotFoundPage, RequireAuth, RequireDentist, RouteErrorPage, ScreenErrorPage } from './app_shell.jsx';
import { LoginPage } from '../feature/auth/view/login_view.jsx';

const clinic = () => import('../feature/clinic/view/clinic_view.jsx');
const patients = () => import('../feature/patient/view/patient_view.jsx');
const inventory = () => import('../feature/inventory/view/inventory_view.jsx');
const dailyMap = () => import('../feature/daily_map/view/daily_map_view.jsx');
const appointment = () => import('../feature/agenda/view/appointment_form_view.jsx');

function screen(path, load, name, dentistOnly = false) {
    const Screen = lazy(() => load().then(module => ({ default: module[name] })));
    return { path, element: dentistOnly ? <RequireDentist><Screen/></RequireDentist> : <Screen/> };
}

// Rotas em hash para a hospedagem estática. O shell faz a transição enquanto o módulo da tela carrega.
export const router = createHashRouter([
    { path: 'entrar', element: <LoginPage/>, errorElement: <RouteErrorPage/> },
    {
        element: <RequireAuth><AppShell/></RequireAuth>,
        errorElement: <RouteErrorPage/>,
        children: [{
            errorElement: <ScreenErrorPage/>,
            children: [
                { index: true, element: <Navigate to="/hoje" replace/> },
                screen('hoje', () => import('../feature/agenda/view/today_view.jsx'), 'TodayPage'),
                screen('agenda', () => import('../feature/agenda/view/agenda_view.jsx'), 'AgendaPage'),
                screen('agenda/nova', appointment, 'AppointmentFormPage'),
                screen('agenda/:id/editar', appointment, 'AppointmentFormPage'),
                screen('pacientes', patients, 'PatientListPage'),
                screen('pacientes/novo', patients, 'PatientFormPage'),
                screen('pacientes/:id', patients, 'PatientDetailPage'),
                screen('pacientes/:id/editar', patients, 'PatientFormPage'),
                screen('clinica', clinic, 'ClinicPage'),
                screen('clinica/editar', clinic, 'ClinicFormPage', true),
                screen('clinica/dentistas', clinic, 'DentistListPage'),
                screen('clinica/dentistas/novo', clinic, 'DentistFormPage', true),
                screen('clinica/dentistas/:id/editar', clinic, 'DentistFormPage', true),
                screen('clinica/procedimentos', clinic, 'ProcedureListPage'),
                screen('clinica/procedimentos/novo', clinic, 'ProcedureFormPage', true),
                screen('clinica/procedimentos/:id/editar', clinic, 'ProcedureFormPage', true),
                screen('clinica/usuarios', () => import('../feature/clinic/view/user_list_view.jsx'), 'UserListPage', true),
                screen('clinica/usuarios/novo', clinic, 'UserFormPage', true),
                screen('clinica/usuarios/:id/editar', clinic, 'UserFormPage', true),
                screen('minha-conta/configuracoes', () => import('../feature/account/view/account_settings.jsx'), 'AccountSettingsPage'),
                screen('minha-conta/senha', () => import('../feature/auth/view/password_view.jsx'), 'PasswordPage'),
                screen('painel', () => import('../feature/dashboard/view/dashboard_view.jsx'), 'DashboardPage', true),
                screen('mapa', dailyMap, 'DailyMapListPage', true),
                screen('mapa/novo', dailyMap, 'DailyMapFormPage', true),
                screen('mapa/:id', dailyMap, 'DailyMapDetailPage', true),
                screen('mapa/:id/editar', dailyMap, 'DailyMapFormPage', true),
                screen('estoque', inventory, 'InventoryPage', true),
                screen('estoque/materiais/novo', inventory, 'ProductFormPage', true),
                screen('estoque/materiais/:id', inventory, 'ProductDetailPage', true),
                screen('estoque/materiais/:id/editar', inventory, 'ProductFormPage', true),
                screen('estoque/equipamentos/novo', inventory, 'EquipmentFormPage', true),
                screen('estoque/equipamentos/:id/editar', inventory, 'EquipmentFormPage', true),
                { path: '*', element: <NotFoundPage/> },
            ],
        }],
    },
]);
