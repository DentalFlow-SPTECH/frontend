import axios from 'axios';
import { rememberError } from './last_error.js';

// Em desenvolvimento o Vite repassa /dentalflow-api para o backend (o backend não tem CORS).
export const apiBaseUrl = import.meta.env?.VITE_API_URL ?? '/dentalflow-api/v1';

export class ApiError extends Error {
    constructor({ code = 'GEN001', status = 0, message, detail = null }) {
        super(message);
        this.name = 'ApiError';
        this.code = code;
        this.status = status;
        this.detail = detail;
    }
}

const defaultMessages = {
    0: 'Não foi possível falar com o servidor. Verifique a conexão e tente de novo.',
    401: 'Usuário ou senha incorretos, ou a sessão terminou. Entre novamente.',
    429: 'Muitas tentativas de entrada. Aguarde alguns minutos e tente de novo.',
    403: 'Seu perfil não tem acesso a esta área.',
    404: 'Não encontramos este registro.',
    500: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
};

// Normaliza qualquer falha no formato { code, status, message } do guia de integração.
// 401 e 403 usam textos próprios: a API responde sem corpo ou com acentuação quebrada nesses casos.
export function toApiError(error) {
    if (error instanceof ApiError)
        return error;
    const response = error?.response;
    if (!response)
        return new ApiError({ code: 'NETWORK', status: 0, message: defaultMessages[0] });
    const status = response.status;
    const body = response.data && typeof response.data === 'object' ? response.data : {};
    const code = body.code ?? (status === 401 ? 'AUTH001' : status === 403 ? 'AUTH002' : status === 404 ? 'NFD001' : 'GEN001');
    const message = status === 401 || status === 403 ? defaultMessages[status]
        : status >= 500 ? defaultMessages[500]
        : body.message || defaultMessages[status] || 'Não foi possível concluir a operação.';
    return new ApiError({ code, status, message, detail: body.cause ?? null });
}

// `session` precisa de accessToken(), canRenew() e renewed(data); sem ele as chamadas saem sem token.
// O token é renovado antes de vencer e, se a API recusar com 401, o cliente renova uma vez e repete a chamada.
// A renovação é única por vez: duas chamadas ao mesmo tempo não gastam o mesmo cookie (a API trataria como roubo).
export function createHttpClient({ session, onUnauthorized, baseURL = apiBaseUrl, adapter } = {}) {
    // X-Requested-With é exigido pela API nas rotas que leem o cookie de renovação.
    const http = axios.create({ baseURL, adapter, timeout: 20000, withCredentials: true, headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
    let renewing = null;
    http.renewSession = () => {
        renewing ??= http.post('/auth/refresh', null, { skipAuth: true })
            .then(data => {
                session?.renewed(data);
                return data;
            })
            .finally(() => { renewing = null; });
        return renewing;
    };

    http.interceptors.request.use(async config => {
        if (config.skipAuth || !session)
            return config;
        if (!config.retried)
            config.clinicScope = config.globalScope ? null : config.clinicScopeOverride ?? session.clinicHeader?.();
        if (config.clinicScope != null)
            config.headers['X-Clinic-Id'] = String(config.clinicScope);
        if (!session.accessToken() && session.canRenew()) {
            try {
                await http.renewSession();
            }
            catch (error) {
                // Sem conexão a chamada segue e falha sozinha; 401 aqui significa sessão encerrada.
                if (error.status === 401) {
                    onUnauthorized?.(error);
                    throw error;
                }
            }
        }
        const token = session.accessToken(0);
        if (token)
            config.headers.Authorization = `Bearer ${token}`;
        return config;
    });
    http.interceptors.response.use(response => response.config.responseType === 'blob' ? response.data : response.data?.data, async error => {
        const apiError = toApiError(error);
        const config = error?.config;
        if (apiError.status !== 401)
            rememberError(config, apiError.status);
        if (apiError.status !== 401 || !config || config.skipAuth || config.signingIn)
            return Promise.reject(apiError);
        if (!config.retried && session?.canRenew()) {
            try {
                await http.renewSession();
            }
            catch (renewError) {
                if (renewError.status !== 401)
                    return Promise.reject(renewError);
                onUnauthorized?.(apiError);
                return Promise.reject(apiError);
            }
            // A repetição passa de novo por aqui com `retried`: um segundo 401 encerra a sessão.
            return http.request({ ...config, retried: true });
        }
        onUnauthorized?.(apiError);
        return Promise.reject(apiError);
    });
    return http;
}
