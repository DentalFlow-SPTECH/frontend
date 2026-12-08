import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useRepository } from '../../../app/app_provider.jsx';
import { useToast } from '../../../component/ui/index.js';
import { useQuery } from '../../../component/use_query.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { changePermission } from '../model/user_permissions_model.js';

export function useUserPermissionsViewModel() {
    const { id } = useParams();
    const repository = useRepository('clinic');
    const toast = useToast();
    const query = useQuery(`user-permissions:${id}`, () => repository.permissions(id));
    const [draft, setDraft] = useState(null);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');
    const data = query.data;
    const selected = draft?.id === id ? draft.permissions : data?.permissions ?? [];
    const options = new Map(data?.options.map(option => [option.id, option]));
    const dirty = Boolean(data && (selected.length !== data.permissions.length || selected.some(item => !data.permissions.includes(item))));
    const { confirmation, navigateAfterSave } = useUnsaved(dirty, busy);

    function update(next) {
        setDraft({ id, permissions: next });
        setFailure('');
    }

    async function submit() {
        if (busy || !data)
            return;
        setBusy(true);
        setFailure('');
        try {
            await repository.updatePermissions(id, selected);
            toast({ title: 'Permissões atualizadas' });
            navigateAfterSave('/clinica/usuarios');
        }
        catch (error) {
            setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    return {
        form: data, selected, options, busy, failure, confirmation, submit,
        loading: query.firstLoad, error: query.error, reload: query.reload,
        toggle: (permission, checked) => update(changePermission(selected, options, permission, checked)),
        reset: () => update(data.defaults),
    };
}
