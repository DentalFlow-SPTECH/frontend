// Sessão com JWT (decisão de 05/12/2026, substitui o HTTP Basic provisório de 28/10/2026).
// O token de acesso (15 min) fica só em memória; o de renovação é um cookie HttpOnly que o JavaScript não lê.
// No sessionStorage fica apenas um marcador sem segredo ({ user, lastActivity }) para o F5 saber que pode
// pedir um token novo em /auth/refresh. Fechar a aba encerra a sessão, e 30 minutos sem uso também.
export const sessionKey = 'dental_flow_session';
export const idleLimit = 30 * 60 * 1000;
const idleNotice = 'Sua sessão terminou por inatividade. Entre novamente para continuar.';

// Duração do token pelo próprio JWT (exp - iat), contada no relógio local: um relógio adiantado ou
// atrasado no computador da clínica não faz o token parecer vencido.
function lifetimeOf(accessToken, fallback = 15 * 60 * 1000) {
    try {
        const payload = JSON.parse(atob(accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        const seconds = Number(payload.exp) - Number(payload.iat);
        return seconds > 0 ? seconds * 1000 : fallback;
    }
    catch {
        return fallback;
    }
}

// `storage` segue a interface do Web Storage; sem ele (ou se o navegador bloquear), a sessão fica só em memória.
export function createSession({ storage = null, now = () => Date.now() } = {}) {
    function read() {
        try {
            const raw = storage?.getItem(sessionKey);
            return raw ? JSON.parse(raw) : null;
        }
        catch {
            return null;
        }
    }
    function write(value) {
        try {
            if (value)
                storage?.setItem(sessionKey, JSON.stringify(value));
            else
                storage?.removeItem(sessionKey);
        }
        catch {
            // Armazenamento indisponível: a sessão continua só em memória.
        }
    }

    const saved = read();
    // Marcador antigo (`token` com login:senha em base64) é apagado sem aviso: a senha não fica mais no navegador.
    const legacy = Boolean(saved?.token);
    const valid = !legacy && Boolean(saved?.user && now() - (saved.lastActivity ?? 0) < idleLimit);
    if (saved && !valid)
        write(null);
    let access = null;
    let lastActivity = valid ? saved.lastActivity : 0;
    let state = { user: valid ? saved.user : null, notice: saved && !valid && !legacy ? idleNotice : '', reason: '', restored: valid };
    const listeners = new Set();
    function publish(next) {
        state = { ...state, ...next };
        listeners.forEach(listener => listener());
    }
    const persist = () => write({ user: state.user, lastActivity });
    function apply({ accessToken, user }) {
        access = { value: accessToken, expiresAt: now() + lifetimeOf(accessToken) };
        return user;
    }

    return {
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        getSnapshot: () => state,
        user: () => state.user,
        // Token atual, ou null se faltam menos de `margin` ms para vencer (aí o cliente HTTP renova antes).
        accessToken(margin = 30000) {
            return access && access.expiresAt - now() > margin ? access.value : null;
        },
        // Há sessão para renovar: entrou nesta aba ou reabriu com o marcador válido.
        canRenew: () => Boolean(state.user),
        idleFor: () => (state.user ? now() - lastActivity : 0),
        // `data` é a resposta de /auth/login: { accessToken, expiresAt, user }.
        start(data) {
            const user = apply(data);
            lastActivity = now();
            publish({ user, notice: '', reason: '', restored: false });
            persist();
        },
        // Token renovado em /auth/refresh: troca o token e atualiza os dados do usuário.
        renewed(data) {
            if (!state.user)
                return;
            const user = apply(data);
            publish({ user, restored: false });
            persist();
        },
        // Registra uso; grava no máximo a cada 15 s para não escrever a cada clique.
        touch() {
            if (!state.user)
                return;
            const time = now();
            if (time - lastActivity < 15000)
                return;
            lastActivity = time;
            persist();
        },
        end(notice = '', reason = 'expired') {
            access = null;
            lastActivity = 0;
            write(null);
            publish({ user: null, notice, reason, restored: false });
        },
        expireForInactivity() {
            this.end(idleNotice);
        },
    };
}
