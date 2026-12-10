import { useLocation } from 'react-router-dom';
import { useAuth } from '../../../app/app_provider.jsx';
import { useAccountPreferences } from './account_preferences_provider.jsx';

export function useAccountSettingsViewModel() {
    const preferences = useAccountPreferences();
    const { user } = useAuth();
    const { state } = useLocation();
    const home = user.accessLevel === 'ADMIN' ? '/administracao' : '/hoje';

    return {
        ...preferences,
        back: { to: state?.returnTo ?? home, label: 'Voltar' },
        passwordBack: { to: '/minha-conta/configuracoes', label: 'Configurações', state },
    };
}
