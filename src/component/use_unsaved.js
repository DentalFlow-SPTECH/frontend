import { useEffect, useRef } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { useToast } from './ui/toast.jsx';

export function useUnsaved(dirty, busy) {
    const navigate = useNavigate();
    const toast = useToast();
    const leavingAfterSave = useRef(false);
    const blocker = useBlocker(() => (dirty || busy) && !leavingAfterSave.current);
    useEffect(() => {
        if (blocker.state === 'blocked' && busy) {
            blocker.reset();
            toast({ group: 'salvamento', tone: 'info', title: 'Salvando alterações', description: 'Aguarde o salvamento para sair desta página.' });
        }
    }, [blocker, busy, toast]);

    useEffect(() => {
        if (!dirty && !busy)
            return;
        const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty, busy]);

    return {
        confirmation: !busy && blocker.state === 'blocked' ? { stay: blocker.reset, discard: blocker.proceed } : null,
        navigateAfterSave(to, options = { replace: true }) {
            leavingAfterSave.current = true;
            try {
                navigate(to, options);
            }
            finally {
                leavingAfterSave.current = false;
            }
        },
    };
}
