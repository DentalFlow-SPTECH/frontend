import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { defaultPreferences, limitTextScale, samePreferences } from '../model/account_preferences.js';

const AccountPreferencesContext = createContext(null);

export function AccountPreferencesProvider({ userId, children }) {
    const repository = useRepository('auth');
    const query = useQuery(userId, repository.preferences);
    const [pending, setPending] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const preferences = pending ?? query.data ?? defaultPreferences;
    const { textScale, theme } = preferences;

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.accountTheme = theme;
        root.style.setProperty('--account-text-scale', `${limitTextScale(textScale)}%`);
        return () => {
            delete root.dataset.accountTheme;
            root.style.removeProperty('--account-text-scale');
        };
    }, [textScale, theme]);

    async function save(updates) {
        if (query.loading || query.error || pending)
            return;
        const next = { ...preferences, ...updates };
        if (samePreferences(preferences, next))
            return;
        setFeedback(null);
        setPending(next);
        try {
            query.setData(await repository.updatePreferences(next));
            setFeedback({ message: 'Preferências salvas.' });
        }
        catch (error) {
            setFeedback({ error: true, message: error.message });
        }
        finally {
            setPending(null);
        }
    }

    return <AccountPreferencesContext.Provider value={{
        preferences, loading: query.loading, loadError: query.error, reload: query.reload,
        save, saving: pending !== null, feedback,
    }}>{children}</AccountPreferencesContext.Provider>;
}

export function useAccountPreferences() {
    return useContext(AccountPreferencesContext);
}
