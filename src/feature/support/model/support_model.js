import { dateShort } from '../../../component/format.js';

// Situações dos pedidos de ajuda. A clínica e a equipe leem "AGUARDANDO_CLINICA" de lados diferentes.
const statuses = {
    ABERTO: { label: 'Aberto', tone: 'danger' },
    EM_ANDAMENTO: { label: 'Em andamento', tone: 'info' },
    AGUARDANDO_CLINICA: { label: 'Aguardando a clínica', clinicLabel: 'Esperando sua resposta', tone: 'warning' },
    RESOLVIDO: { label: 'Resolvido', tone: 'success' },
};

export const supportStatuses = Object.keys(statuses);

export function statusMeta(status, side = 'team') {
    const meta = statuses[status] ?? { label: status, tone: 'neutral' };
    return { label: side === 'clinic' ? meta.clinicLabel ?? meta.label : meta.label, tone: meta.tone };
}

// Mesmo padrão da API: o pedido não pode levar CPF.
const cpfPattern = /(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/;
export const mentionsCpf = text => cpfPattern.test(String(text ?? ''));

export function supportTextError(text) {
    const value = String(text ?? '').trim();
    if (!value)
        return 'Conte o que aconteceu.';
    if (value.length > 2000)
        return 'Use até 2.000 caracteres.';
    if (mentionsCpf(value))
        return 'Tire o CPF do texto. O pedido não pode ter dados de pacientes.';
    return null;
}

// "Edge 142 · Windows": só nome, versão principal e sistema, sem o texto completo do navegador.
export function browserSummary(userAgent = '') {
    const ua = String(userAgent);
    const found = [[/Edg\/(\d+)/, 'Edge'], [/OPR\/(\d+)/, 'Opera'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/Firefox\/(\d+)/, 'Firefox'],
        [/Chrome\/(\d+)/, 'Chrome'], [/Version\/(\d+).*Safari/, 'Safari']].map(([pattern, name]) => [ua.match(pattern), name]).find(([match]) => match);
    const system = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows'
        : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
    return [found ? `${found[1]} ${found[0][1]}` : 'Navegador desconhecido', system].filter(Boolean).join(' · ');
}

export function relativeTime(value, now = new Date()) {
    if (!value)
        return '';
    const date = new Date(value);
    const minutes = Math.max(0, Math.round((now - date) / 60000));
    if (minutes < 1)
        return 'agora';
    if (minutes < 60)
        return `há ${minutes} min`;
    const hours = Math.round(minutes / 60);
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay)
        return `há ${hours} h`;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString())
        return 'ontem';
    return dateShort(String(value).slice(0, 10));
}

export const timeLabel = value => `${dateShort(String(value).slice(0, 10))} às ${String(value).slice(11, 16)}`;

// Nome da tela anexado ao pedido. Vem da rota, nunca do título da página: a ficha de um paciente tem o nome dele no título.
const screens = [
    [/^\/hoje/, 'Início'], [/^\/agenda\/nova/, 'Agendar consulta'], [/^\/agenda\/\d+\/editar/, 'Editar consulta'], [/^\/agenda/, 'Agenda'],
    [/^\/pacientes\/novo/, 'Novo paciente'], [/^\/pacientes\/\d+\/editar/, 'Editar paciente'], [/^\/pacientes\/\d+/, 'Ficha do paciente'], [/^\/pacientes/, 'Pacientes'],
    [/^\/clinica\/dentistas/, 'Clínica · Dentistas'], [/^\/clinica\/procedimentos/, 'Clínica · Procedimentos'], [/^\/clinica\/usuarios/, 'Clínica · Acessos'],
    [/^\/clinica/, 'Clínica'], [/^\/clinicas/, 'Minhas clínicas'], [/^\/minha-agenda/, 'Minha agenda'], [/^\/minha-conta\/senha/, 'Trocar senha'],
    [/^\/minha-conta/, 'Configurações da conta'], [/^\/painel/, 'Painel'], [/^\/financeiro/, 'Financeiro'], [/^\/convenios\/novo/, 'Nova cobrança de convênio'],
    [/^\/convenios\/\d+/, 'Cobrança de convênio'], [/^\/convenios/, 'Convênios'], [/^\/mapa\/novo/, 'Novo mapa do dia'], [/^\/mapa\/\d+/, 'Mapa do dia (lançamento)'],
    [/^\/mapa/, 'Mapa do dia'], [/^\/estoque/, 'Estoque'],
];

export function screenName(pathname = '') {
    return screens.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'Outra tela';
}
