import { brl, dateShort } from '../../../component/format.js';
import { parseMoney } from '../../clinic/model/clinic_model.js';

const statuses = {
    AGUARDANDO_COMPROVANTES: { label: 'Comprovantes pendentes', tone: 'warning' },
    PRONTA_ENVIO: { label: 'Pronta para envio', tone: 'info' },
    AGUARDANDO_RETORNO: { label: 'Aguardando retorno', tone: 'info' },
    SEM_GLOSA: { label: 'Sem glosa', tone: 'success' },
    EM_RECURSO: { label: 'Em recurso', tone: 'warning' },
    RECUPERADA: { label: 'Glosa recuperada', tone: 'success' },
    ENCERRADA: { label: 'Perda confirmada', tone: 'danger' },
};

export const claimActions = {
    ENVIAR: { label: 'Registrar envio', done: 'Envio registrado' },
    REGISTRAR_SEM_GLOSA: { label: 'Registrar retorno sem glosa', done: 'Retorno registrado' },
    REGISTRAR_GLOSA: { label: 'Registrar glosa', done: 'Glosa registrada', amount: 'Valor glosado', note: 'Motivo da glosa', requiredNote: true },
    REGISTRAR_RECURSO: { label: 'Registrar recurso', done: 'Recurso registrado' },
    REGISTRAR_RECUPERACAO: { label: 'Registrar recuperação', done: 'Recuperação registrada', amount: 'Valor recuperado' },
    ENCERRAR: { label: 'Encerrar com perda', done: 'Cobrança encerrada', note: 'Motivo do encerramento', requiredNote: true, danger: true },
};

const actionsByStatus = {
    PRONTA_ENVIO: ['ENVIAR'],
    AGUARDANDO_RETORNO: ['REGISTRAR_GLOSA', 'REGISTRAR_SEM_GLOSA'],
    GLOSA_ABERTA: ['REGISTRAR_RECURSO', 'REGISTRAR_RECUPERACAO', 'ENCERRAR'],
    EM_RECURSO: ['REGISTRAR_RECUPERACAO', 'ENCERRAR'],
};

export const eventLabels = {
    CRIADA: 'Cobrança criada', DADOS_ATUALIZADOS: 'Dados atualizados',
    ...Object.fromEntries(Object.entries(claimActions).map(([action, item]) => [action, item.done])),
};

export function claimStatus(claim) {
    if (claim.status === 'GLOSA_ABERTA')
        return { label: Number(claim.denied) === Number(claim.details.amount) ? 'Glosa total' : 'Glosa parcial', tone: 'danger' };
    return statuses[claim.status] ?? { label: claim.status, tone: 'neutral' };
}

export const editableClaim = status => status === 'AGUARDANDO_COMPROVANTES' || status === 'PRONTA_ENVIO';
export const availableClaimActions = status => actionsByStatus[status] ?? [];
export const moneyOrUnknown = value => value == null ? 'Valor a confirmar' : brl(value);
export const claimRemaining = claim => Math.round((Number(claim.denied) - Number(claim.recovered)) * 100) / 100;

export function claimPriority(claim) {
    switch (claim.status) {
        case 'AGUARDANDO_COMPROVANTES': return { action: 'Providenciar comprovantes', detail: claim.details.missingDocuments, tone: 'warning' };
        case 'PRONTA_ENVIO': return { action: 'Registrar envio', tone: 'info' };
        case 'EM_RECURSO': return { action: 'Acompanhar recurso', detail: claim.denialReason, tone: 'warning' };
        default: return { action: 'Revisar ' + claimStatus(claim).label.toLocaleLowerCase('pt-BR'), detail: claim.denialReason, tone: 'danger' };
    }
}

export const emptyClaimForm = () => ({ procedure: '', operator: '', guide: '', amount: '', deadline: '', missingDocuments: '' });

export function claimFormFrom(details) {
    return { ...emptyClaimForm(), procedure: details.procedure, operator: details.operator, guide: details.guide ?? '',
        amount: details.amount == null ? '' : String(details.amount).replace('.', ','), deadline: details.deadline ?? '',
        missingDocuments: details.missingDocuments ?? '' };
}

function parseClaimAmount(value) {
    const input = value.trim().replace(/^R\$\s*/, '');
    if (!input)
        return null;
    if (/^\d+(?:[,.]\d{1,2})?$/.test(input))
        return parseMoney(input);
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(input))
        return parseMoney(input.replaceAll('.', ''));
    return NaN;
}

const invalidAmount = amount => !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99;

export function validateClaim(form, hasVisit, needsProcedure) {
    const errors = {};
    if (!hasVisit)
        errors.visit = 'Escolha um atendimento de convênio.';
    if (needsProcedure && !form.procedure.trim())
        errors.procedure = 'Informe o procedimento realizado.';
    if (!form.operator.trim())
        errors.operator = 'Informe o convênio.';
    if (form.amount.trim() && invalidAmount(parseClaimAmount(form.amount)))
        errors.amount = 'Informe um valor maior que zero com até duas casas decimais.';
    return errors;
}

export function validateEvent(action, form, claim) {
    const { amount, requiredNote } = claimActions[action];
    const errors = {};
    if (amount) {
        const limit = action === 'REGISTRAR_GLOSA' ? Number(claim.details.amount) : claimRemaining(claim);
        const submittedAmount = parseClaimAmount(form.amount);
        if (invalidAmount(submittedAmount))
            errors.amount = 'Informe um valor maior que zero com até duas casas decimais.';
        else if (submittedAmount > limit)
            errors.amount = 'Use um valor até ' + brl(limit) + '.';
    }
    if (requiredNote && !form.note.trim())
        errors.note = 'Informe o motivo.';
    if (!form.date)
        errors.date = 'Informe a data.';
    return errors;
}

export const claimPayload = form => ({
    procedure: form.procedure.trim() || null,
    operator: form.operator.trim(),
    guide: form.guide.trim() || null,
    amount: parseClaimAmount(form.amount),
    deadline: form.deadline || null,
    missingDocuments: form.missingDocuments.trim() || null,
});

export const eventPayload = form => ({
    amount: parseClaimAmount(form.amount), note: form.note.trim() || null, date: form.date || null,
});

export const visitLabel = visit => `${visit.procedure ?? 'Procedimento a identificar'} · ${dateShort(visit.date)} · linha ${visit.lineNumber}`;

export function claimsLink(month, dentistId, suffix = '', { mapId, page } = {}) {
    const params = new URLSearchParams({ mes: month });
    if (dentistId)
        params.set('dentista', dentistId);
    if (mapId)
        params.set('mapa', mapId);
    if (page)
        params.set('pagina', page);
    return `/convenios${suffix}?${params}`;
}
