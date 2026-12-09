import { lazy } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { AppShell, NotFoundPage, RequireAuth, RequirePermission, RouteErrorPage, ScreenErrorPage, SignOutPage } from './app_shell.jsx';
import { LoginPage } from '../feature/auth/view/login_view.jsx';
import { permissions } from '../feature/auth/model/permissions.js';

const clinic = () => import('../feature/clinic/view/clinic_view.jsx');
const patients = () => import('../feature/patient/view/patient_view.jsx');
const inventory = () => import('../feature/inventory/view/inventory_view.jsx');
const dailyMap = () => import('../feature/daily_map/view/daily_map_view.jsx');
const insurance = () => import('../feature/insurance_claim/view/insurance_claim_view.jsx');
const appointment = () => import('../feature/agenda/view/appointment_form_view.jsx');
const dentistArea = () => import('../feature/clinic/view/dentist_area_view.jsx');
const clinics = () => import('../feature/clinic/view/managed_clinics_view.jsx');

function screen(path, load, name, permission) {
    const Screen = lazy(() => load().then(module => ({ default: module[name] })));
    return { path, element: permission ? <RequirePermission permission={permission}><Screen/></RequirePermission> : <Screen/> };
}

// Rotas em hash para a hospedagem estática. O shell faz a transição enquanto o módulo da tela carrega.
export const router = createHashRouter([
    { path: 'entrar', element: <LoginPage/>, errorElement: <RouteErrorPage/> },
    { path: 'sair', element: <SignOutPage/>, errorElement: <RouteErrorPage/> },
    {
        element: <RequireAuth><AppShell/></RequireAuth>,
        errorElement: <RouteErrorPage/>,
        children: [{
            errorElement: <ScreenErrorPage/>,
            children: [
                { index: true, element: <Navigate to="/hoje" replace/> },
                screen('hoje', () => import('../feature/agenda/view/today_view.jsx'), 'TodayPage'),
                screen('agenda', () => import('../feature/agenda/view/agenda_view.jsx'), 'AgendaPage', permissions.agendaRead),
                screen('agenda/nova', appointment, 'AppointmentFormPage', permissions.appointmentCreate),
                screen('agenda/:id/editar', appointment, 'AppointmentFormPage', permissions.appointmentEdit),
                screen('pacientes', patients, 'PatientListPage', permissions.patientRead),
                screen('pacientes/novo', patients, 'PatientFormPage', permissions.patientCreate),
                screen('pacientes/:id', patients, 'PatientDetailPage', permissions.patientRead),
                screen('pacientes/:id/editar', patients, 'PatientFormPage', permissions.patientEdit),
                screen('clinica', clinic, 'ClinicPage', permissions.clinicRead),
                screen('clinica/editar', clinic, 'ClinicFormPage', permissions.clinicEdit),
                screen('clinica/dentistas', clinic, 'DentistListPage', permissions.clinicRead),
                screen('clinica/dentistas/novo', clinic, 'DentistFormPage', permissions.dentistCreate),
                screen('clinica/dentistas/:id', dentistArea, 'DentistAreaPage'),
                screen('clinica/dentistas/:id/editar', clinic, 'DentistFormPage', permissions.dentistEdit),
                screen('minha-agenda', dentistArea, 'DentistAreaPage'),
                screen('clinicas', clinics, 'ManagedClinicsPage'),
                screen('clinicas/nova', clinics, 'CreateClinicPage'),
                screen('clinicas/:id/acessos', clinics, 'ClinicMembershipsPage'),
                screen('administracao', () => import('../feature/system/view/system_view.jsx'), 'SystemPage'),
                screen('clinica/procedimentos', clinic, 'ProcedureListPage', permissions.clinicRead),
                screen('clinica/procedimentos/novo', clinic, 'ProcedureFormPage', permissions.procedureCreate),
                screen('clinica/procedimentos/:id/editar', clinic, 'ProcedureFormPage', permissions.procedureEdit),
                screen('clinica/usuarios', () => import('../feature/clinic/view/user_list_view.jsx'), 'UserListPage', permissions.manageUsers),
                screen('clinica/usuarios/novo', clinic, 'UserFormPage', permissions.manageUsers),
                screen('clinica/usuarios/:id/editar', clinic, 'UserFormPage', permissions.manageUsers),
                screen('clinica/usuarios/:id/permissoes', () => import('../feature/clinic/view/user_permissions_view.jsx'), 'UserPermissionsPage', permissions.manageUsers),
                screen('minha-conta/configuracoes', () => import('../feature/account/view/account_settings.jsx'), 'AccountSettingsPage'),
                screen('minha-conta/senha', () => import('../feature/auth/view/password_view.jsx'), 'PasswordPage'),
                screen('painel', () => import('../feature/dashboard/view/dashboard_view.jsx'), 'DashboardPage', permissions.dashboardRead),
                screen('financeiro', () => import('../feature/dashboard/view/finance_view.jsx'), 'FinancePage', permissions.dashboardRead),
                screen('convenios', insurance, 'InsuranceClaimsPage', permissions.claimRead),
                screen('convenios/novo', insurance, 'InsuranceClaimFormPage', permissions.claimCreate),
                screen('convenios/:id', insurance, 'InsuranceClaimPage', permissions.claimRead),
                screen('convenios/:id/editar', insurance, 'InsuranceClaimFormPage', permissions.claimUpdate),
                screen('mapa', dailyMap, 'DailyMapListPage', permissions.mapRead),
                screen('mapa/novo', dailyMap, 'DailyMapFormPage', permissions.mapCreate),
                screen('mapa/:id', dailyMap, 'DailyMapDetailPage', permissions.mapRead),
                screen('mapa/:id/editar', dailyMap, 'DailyMapFormPage', permissions.mapEdit),
                screen('estoque', inventory, 'InventoryPage', permissions.inventoryRead),
                screen('estoque/materiais/novo', inventory, 'ProductFormPage', permissions.inventoryCreate),
                screen('estoque/materiais/:id', inventory, 'ProductDetailPage', permissions.inventoryRead),
                screen('estoque/materiais/:id/editar', inventory, 'ProductFormPage', permissions.inventoryEdit),
                screen('estoque/equipamentos/novo', inventory, 'EquipmentFormPage', permissions.inventoryCreate),
                screen('estoque/equipamentos/:id/editar', inventory, 'EquipmentFormPage', permissions.inventoryEdit),
                { path: '*', element: <NotFoundPage/> },
            ],
        }],
    },
]);
