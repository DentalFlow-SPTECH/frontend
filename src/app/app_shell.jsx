import { Suspense, useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Ellipsis, House, LogOut, MapPinOff, RotateCw, Settings, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useAuth, useRepository } from './app_provider.jsx';
import { useAppShellViewModel } from './use_app_shell_view_model.js';
import { Avatar, Button, ButtonLink, DropdownMenu, EmptyState, Panel, Skeleton } from '../component/ui/index.js';
import { BrandMark } from '../component/brand.jsx';
import { AccountPreferencesProvider } from '../feature/account/view_model/account_preferences_provider.jsx';
import { LibrasLauncher } from '../feature/account/view/libras_launcher.jsx';
import { DesktopSidebar } from './desktop_sidebar.jsx';
import { can } from '../feature/auth/model/permissions.js';
import styles from './app_shell.module.css';

function Brand({ sidebar = false }) {
    return <Link to="/hoje" className={styles.brand} data-sidebar={sidebar || undefined} aria-label="Dental Flow — Hoje">
        <BrandMark size={34}/><House className={styles.brandFallback} aria-hidden="true"/><span>Dental <b>Flow</b></span>
    </Link>;
}

function UserMenu({ vm, compact = false, sidebar = false }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return <DropdownMenu
        trigger={<button type="button" className={styles.me} data-sidebar={sidebar || undefined}
            data-current={pathname.startsWith('/minha-conta/') || undefined}
            aria-label={vm.user.name + ' ' + vm.role + ' — menu da conta'}>
            <Avatar name={vm.user.name} size="sm"/>
            {!compact && <span className={styles.meText} data-sidebar-label><b>{vm.user.name}</b><small>{vm.role}</small></span>}
            {!compact && <ChevronDown aria-hidden="true"/>}
        </button>}
        items={[
            { key: 'who', header: `${vm.user.name} · ${vm.role}` },
            { key: 'sep', separator: true },
            { key: 'settings', label: 'Configurações', icon: Settings, onSelect: () => navigate('/minha-conta/configuracoes') },
            { key: 'out', label: 'Sair', icon: LogOut, danger: true, onSelect: vm.signOut },
        ]}/>;
}

export function AppShell() {
    const vm = useAppShellViewModel();
    const location = useLocation();
    const { setMoreOpen } = vm;
    useEffect(() => { setMoreOpen(false); }, [location.pathname, setMoreOpen]);
    const moreActive = vm.more.some(item => location.pathname.startsWith(item.to));
    return <AccountPreferencesProvider key={vm.user.id} userId={vm.user.id}><div className={styles.shell}>
        <a className={styles.skip} href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById('conteudo')?.focus(); }}>Pular para o conteúdo</a>
        <DesktopSidebar tabs={vm.tabs} management={vm.more} brand={<Brand sidebar/>} account={<UserMenu vm={vm} sidebar/>}/>
        <header className={styles.mobileTop}>
            <Brand/>
            <UserMenu vm={vm} compact/>
        </header>
        <main id="conteudo" tabIndex={-1} className={styles.main}>
            <Suspense fallback={<Skeleton rows={3} height={72}/>}><Outlet/></Suspense>
            <LibrasLauncher/>
        </main>
        <nav className={styles.tabbar} aria-label="Navegação principal">
            {vm.tabs.map(item => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? styles.active : undefined}><span className={styles.tabIcon}><item.icon aria-hidden="true"/></span><span className={styles.tabLabel}>{item.label}</span></NavLink>)}
            {vm.more.length > 0 && <button type="button" className={moreActive ? styles.active : undefined} onClick={() => vm.setMoreOpen(true)} aria-haspopup="dialog"><span className={styles.tabIcon}><Ellipsis aria-hidden="true"/></span><span className={styles.tabLabel}>Mais</span></button>}
        </nav>
        {vm.more.length > 0 && <Panel open={vm.moreOpen} onOpenChange={vm.setMoreOpen} title="Mais opções">
            <ul className={styles.moreList}>
                {vm.more.map(item => <li key={item.to}><Link to={item.to}><span className={styles.moreIcon}><item.icon aria-hidden="true"/></span><span><b>{item.label}</b><small>{item.hint}</small></span><ChevronRight aria-hidden="true"/></Link></li>)}
            </ul>
            <button type="button" className={styles.signOut} onClick={vm.signOut}><LogOut aria-hidden="true"/>Sair da conta</button>
        </Panel>}
    </div></AccountPreferencesProvider>;
}

export function RequireAuth({ children }) {
    const { user, reason } = useAuth();
    const location = useLocation();
    if (!user)
        return <Navigate to={reason === 'signed_out' ? '/entrar' : `/entrar?volta=${encodeURIComponent(location.pathname + location.search)}`} replace/>;
    return children;
}

export function RequirePermission({ permission, children }) {
    const { user } = useAuth();
    return can(user, permission) ? children : <ForbiddenPage/>;
}

export function SignOutPage() {
    const { user } = useAuth();
    const repository = useRepository('auth');
    const requested = useLocation().state?.signOut === true;
    useEffect(() => { if (requested && user) repository.signOut(); }, [repository, requested, user]);
    if (user)
        return requested ? null : <Navigate to="/hoje" replace/>;
    return <Navigate to="/entrar" replace/>;
}

export function ForbiddenPage() {
    return <div className={styles.page}><h1 className="sr-only">Sem acesso</h1>
        <EmptyState icon={ShieldAlert} title="Sua conta não tem acesso a esta área" action={<ButtonLink to="/hoje">Voltar para Hoje</ButtonLink>}>Fale com a pessoa responsável pela clínica se precisar acessar esta tela.</EmptyState>
    </div>;
}

export function NotFoundPage() {
    return <div className={styles.page}><h1 className="sr-only">Página não encontrada</h1>
        <EmptyState icon={MapPinOff} title="Não encontramos esta página" action={<ButtonLink to="/hoje">Voltar para Hoje</ButtonLink>}>O endereço pode ter mudado. Use o menu para chegar à tela que você procura.</EmptyState>
    </div>;
}

// Erro dentro de uma tela: mantém o menu e oferece tentar de novo (a sessão sobrevive ao recarregar).
export function ScreenErrorPage() {
    return <div className={styles.page}><h1 className="sr-only">Erro nesta tela</h1>
        <EmptyState icon={TriangleAlert} title="Algo deu errado nesta tela" action={<div className={styles.errorActions}>
            <Button icon={RotateCw} onClick={() => window.location.reload()}>Tentar de novo</Button>
            <ButtonLink to="/hoje" variant="secondary">Voltar para Hoje</ButtonLink>
        </div>}>Os dados salvos não foram afetados. Se continuar, avise o suporte.</EmptyState>
    </div>;
}

export function RouteErrorPage() {
    return <main className={styles.errorPage}><h1>Não foi possível abrir esta página</h1><p>Recarregue a página para tentar de novo.</p><a href={import.meta.env.BASE_URL}>Reabrir o Dental Flow</a></main>;
}
