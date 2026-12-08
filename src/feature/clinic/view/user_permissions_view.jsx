import { Button, Card, Checkbox, FormPage } from '../../../component/ui/index.js';
import { roleLabel } from '../../auth/model/auth_model.js';
import { permissionGroups } from '../model/user_permissions_model.js';
import { useUserPermissionsViewModel } from '../view_model/use_user_permissions_view_model.js';
import styles from './user_permissions.module.css';

export function UserPermissionsPage() {
    const vm = useUserPermissionsViewModel();
    const profile = vm.form ? roleLabel(vm.form.accessLevel) : '';
    return <FormPage title={vm.form ? `Permissões de ${vm.form.name}` : 'Permissões'} subtitle={profile}
        back={{ to: '/clinica/usuarios', label: 'Acessos da clínica' }} vm={vm} width="wide" submitLabel="Salvar permissões"
        notice={<p>Escolha o que esta pessoa pode consultar, cadastrar e alterar. Uma mudança de permissões encerra as sessões abertas da conta.</p>}>
        <div className={styles.groups}>
            {permissionGroups.map(group => <Card key={group.name} title={group.name}>
                {group.resources.map(resource => <fieldset className={styles.resource} key={resource.name}>
                    <legend>{resource.name}</legend>
                    <div className={styles.actions}>
                        {resource.actions.map(([id, label]) => <Checkbox key={id} label={label} disabled={vm.busy || !vm.options.get(id)?.available}
                            aria-label={`${label} · ${resource.name}`} checked={vm.selected.includes(id)}
                            onChange={event => vm.toggle(id, event.target.checked)}/>)}
                    </div>
                    {resource.actions.every(([id]) => !vm.options.get(id)?.available) &&
                        <p className={styles.hint}>Este recurso exige vínculo com dentista.</p>}
                </fieldset>)}
            </Card>)}
        </div>
        <div className={styles.reset}><Button variant="secondary" onClick={vm.reset} disabled={vm.busy}>Restaurar padrão de {profile}</Button></div>
    </FormPage>;
}
