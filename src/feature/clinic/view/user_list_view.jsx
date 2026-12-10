import { Ban, Check, KeyRound, Pencil, Search, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { createPath, useLocation } from 'react-router-dom';
import { Alert, Avatar, Badge, Button, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, ListHeader, PageHeader, Paginated, Skeleton } from '../../../component/ui/index.js';
import { roleLabel } from '../../auth/model/auth_model.js';
import { useUserListViewModel } from '../view_model/use_clinic_view_models.js';
import styles from './user_list.module.css';

export function UserListPage() {
    const vm = useUserListViewModel();
    const location = useLocation();
    const passwordBack = { to: createPath(location), label: 'Acessos da clínica' };
    const back = vm.canReadClinic ? { to: '/clinica', label: 'Clínica' } : { to: '/hoje', label: 'Hoje' };
    return <>
        <PageHeader title="Acessos da clínica" subtitle="Gerencie quem pode entrar no Dental Flow." back={back}
            actions={<ButtonLink to="/clinica/usuarios/novo" icon={UserPlus}>Criar acesso</ButtonLink>}/>
        {vm.error && <ErrorState error={vm.error} onRetry={vm.reload}/>}
        {vm.loading && <Skeleton rows={4} height={56}/>}
        {!vm.loading && !vm.error && !vm.total && <EmptyState icon={Users} title="Nenhum acesso cadastrado"
            action={<ButtonLink to="/clinica/usuarios/novo">Criar acesso</ButtonLink>}/>}
        {vm.total > 0 && <Card><Paginated pager={vm.pager} noun="usuários">
            <ListHeader className={styles.header} filters={vm.columns.controls} columns={['Usuário', 'Perfil', 'Situação', 'Ações']}/>
            {!vm.pager.total && <EmptyState icon={Search} title="Nenhum acesso encontrado"
                action={<Button variant="secondary" onClick={vm.columns.clear}>Limpar filtros de coluna</Button>}/>}
            <ul className={styles.rows}>
                {vm.pager.items.map(user => <li className={styles.row} key={user.id}>
                    <div className={styles.identity}><Avatar name={user.name}/><div><b>{user.name}</b>
                        <small>{user.login}{user.id === vm.self && ' · Você'}</small></div></div>
                    <span>{roleLabel(user.accessLevel)}</span>
                    <Badge tone={user.active ? 'success' : 'neutral'} icon={user.active ? Check : Ban}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
                    <div className={styles.actions}>
                        {user.id === vm.self
                            ? <ButtonLink to="/minha-conta/senha" state={{ back: passwordBack }} icon={KeyRound} variant="secondary">Trocar minha senha</ButtonLink>
                            : <><ButtonLink to={'/clinica/usuarios/' + user.id + '/editar'} variant="secondary" icon={Pencil}
                                aria-label={'Editar ' + user.name}>Editar</ButtonLink>
                                <ButtonLink to={`/clinica/usuarios/${user.id}/permissoes`} variant="secondary" icon={ShieldCheck}
                                    aria-label={`Permissões de ${user.name}`}>Permissões</ButtonLink>
                                <Button variant={user.active ? 'danger' : 'secondary'}
                                    aria-label={(user.active ? 'Desativar ' : 'Reativar ') + user.name}
                                    onClick={() => vm.select(user)}>{user.active ? 'Desativar' : 'Reativar'}</Button></>}
                    </div>
                </li>)}
            </ul>
        </Paginated></Card>}
        <ConfirmDialog open={Boolean(vm.target)} onOpenChange={open => { if (!open && !vm.busy) vm.select(null); }}
            title={(vm.target?.active ? 'Desativar ' : 'Reativar ') + (vm.target?.name ?? '') + '?'}
            description={vm.target?.active ? 'As sessões dessa pessoa serão encerradas.' : 'A pessoa poderá entrar novamente com seu usuário e sua senha.'}
            confirmLabel={vm.target?.active ? 'Desativar acesso' : 'Reativar acesso'} tone={vm.target?.active ? 'danger' : 'primary'}
            busy={vm.busy} onConfirm={vm.confirm}>
            {vm.failure && <Alert tone="danger">{vm.failure}</Alert>}
        </ConfirmDialog>
    </>;
}
