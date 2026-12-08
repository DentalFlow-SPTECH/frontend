import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useToast } from '../../../component/ui/index.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { validatePasswordChange } from '../model/auth_model.js';

export function usePasswordViewModel() {
    const repository = useRepository('auth');
    const { user } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();
    const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmation: '' });
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    useUnsaved(!busy && Object.values(form).some(Boolean));

    function change(name, value) {
        setForm(current => ({ ...current, [name]: value }));
        setErrors(current => ({ ...current, [name]: undefined }));
        setFailure('');
    }

    async function submit() {
        if (busy)
            return;
        const found = validatePasswordChange(form, user.login);
        setErrors(found);
        if (Object.keys(found).length)
            return;
        setBusy(true);
        setFailure('');
        try {
            await repository.changePassword(form.currentPassword, form.newPassword);
            toast({ title: 'Senha alterada' });
            navigate('/hoje', { replace: true });
        }
        catch (error) {
            setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    return { form, errors, failure, busy, change, submit };
}
