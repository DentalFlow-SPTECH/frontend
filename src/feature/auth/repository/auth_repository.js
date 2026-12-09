import { idleLimit } from '../../../data/session.js';

// Login em POST /auth/login: a API devolve o token de acesso e grava o cookie de renovação.
// A senha não fica guardada em lugar nenhum depois do envio.
export function createAuthRepository({ api, session, lookups }) {
    return {
        async signIn(login, password) {
            const data = await api.auth.login({ login: login.trim().toLowerCase(), password });
            lookups.invalidate();
            session.start(data);
            return data.user;
        },
        async changePassword(currentPassword, newPassword) {
            const data = await api.auth.changePassword({ currentPassword, newPassword });
            session.start(data);
        },
        preferences: () => api.auth.preferences(),
        updatePreferences: values => api.auth.updatePreferences(values),
        selectClinic: id => session.selectClinic(id),
        async refreshUser() {
            const user = await api.auth.me();
            lookups.invalidate();
            session.updateUser(user);
            return user;
        },
        // Encerra na hora no navegador e avisa a API para revogar o cookie (sem esperar a resposta).
        signOut() {
            if (!session.getSnapshot().user)
                return;
            lookups.invalidate();
            session.end('', 'signed_out');
            api.auth.logout().catch(() => {});
        },
        // Sessão reaberta depois do F5: pede um token novo com o cookie de renovação.
        async revalidate() {
            if (!session.getSnapshot().restored)
                return;
            try {
                await api.auth.refresh();
            }
            catch (error) {
                if (error.status === 401)
                    session.end('Sua sessão terminou. Entre novamente para continuar.');
            }
        },
        // Uso da tela: renova a sessão ou, se passou do limite sem uso, encerra.
        activity() {
            if (session.idleFor() > idleLimit) {
                this.expire();
                return false;
            }
            session.touch();
            return true;
        },
        checkIdle() {
            if (session.user() && session.idleFor() > idleLimit)
                this.expire();
        },
        // Inatividade: também revoga o cookie, para a sessão não poder ser retomada por outra aba.
        expire() {
            lookups.invalidate();
            session.expireForInactivity();
            api.auth.logout().catch(() => {});
        },
    };
}
