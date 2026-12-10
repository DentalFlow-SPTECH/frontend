// Simulação das rotas novas da Administração: agenda e histórico das cópias, ensaio de restauração e suporte.
const ok = (data, status = 200) => ({ status, body: { status, message: 'ok', data, timestamp: '2026-10-28T09:40:00' } });
const fail = (status, message) => ({ status, body: { status, code: 'BUS001', message, timestamp: '2026-10-28T09:40:00' } });
const cpf = /(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/;

export const backupName = 'daily-20261028-030000.sql.gz';

export function systemState() {
    return {
        restoreStatus: 'IDLE',
        rehearsalStatus: 'IDLE',
        schedule: { dailyTime: '03:00', rehearsalDay: 7, rehearsalTime: '04:00', keepDaily: 7, keepWeekly: 4 },
        items: [{ name: backupName, createdAt: '2026-10-28T03:00:00', bytes: 4300000, kind: 'daily' },
            { name: 'weekly-20261025-030000.sql.gz', createdAt: '2026-10-25T03:00:00', bytes: 4200000, kind: 'weekly' }],
        events: [
            { at: '2026-10-28T03:00:04', kind: 'daily', ok: true, backup: backupName, seconds: 4, detail: '' },
            { at: '2026-10-27T03:00:00', kind: 'daily', ok: false, backup: null, seconds: 1, detail: 'banco indisponível' },
            { at: '2026-10-25T04:10:00', kind: 'rehearsal', ok: true, backup: 'weekly-20261025-030000.sql.gz', seconds: 9, detail: '24 tabelas e 310 registros conferidos' },
        ],
        tickets: [],
        nextId: 1,
    };
}

const summary = (ticket, users) => {
    const user = users.find(item => item.id === ticket.userId);
    return { id: ticket.id, subject: ticket.subject, status: ticket.status, createdAt: ticket.createdAt, updatedAt: ticket.updatedAt,
        unread: ticket.unread, clinicName: 'Clínica Sorriso Centro', requesterName: user?.name ?? 'Pessoa', requesterAccess: user?.accessLevel ?? 'DENTISTA' };
};
const detail = (ticket, users) => ({ summary: summary(ticket, users), context: ticket.context, messages: ticket.messages });

export function openTicket(state, user, text, context = {}, at = '2026-10-28T09:20:00') {
    const ticket = { id: state.nextId++, userId: user.id, subject: text.split('. ')[0].replace(/\.$/, ''), status: 'ABERTO', createdAt: at, updatedAt: at,
        unread: false, context: { screen: context.screen ?? null, version: context.version ?? null, browser: context.browser ?? null, lastError: context.lastError ?? null },
        messages: [{ id: 1, fromTeam: false, author: user.name, text, createdAt: at }] };
    state.tickets.push(ticket);
    return ticket;
}

export function systemHandler(db, state) {
    return ({ method, path, body, user, query }) => {
        if (path === '/support/tickets' || path.startsWith('/support/tickets/')) {
            if (user.accessLevel === 'ADMIN')
                return fail(403, 'Acesso negado.');
            const mine = state.tickets.filter(ticket => ticket.userId === user.id);
            if (path === '/support/tickets' && method === 'GET')
                return ok({ items: mine.map(ticket => summary(ticket, db.users)).reverse(), unread: mine.filter(ticket => ticket.unread).length });
            if (path === '/support/tickets' && method === 'POST') {
                if (!body.text?.trim() || cpf.test(body.text))
                    return fail(422, 'Tire o CPF do texto. O pedido não pode ter dados de pacientes.');
                return ok(detail(openTicket(state, user, body.text.trim(), body, '2026-10-28T09:40:00'), db.users), 201);
            }
            const ticket = mine.find(item => item.id === Number(path.split('/')[3]));
            if (!ticket)
                return fail(404, 'Pedido de ajuda não encontrado.');
            if (path.endsWith('/messages')) {
                ticket.messages.push({ id: ticket.messages.length + 1, fromTeam: false, author: user.name, text: body.text, createdAt: '2026-10-28T09:41:00' });
                ticket.status = 'EM_ANDAMENTO';
            }
            else
                ticket.unread = false;
            return ok(detail(ticket, db.users));
        }
        if (!path.startsWith('/system/'))
            return undefined;
        if (user.accessLevel !== 'ADMIN')
            return fail(403, 'Acesso negado.');
        if (path === '/system/backups')
            return ok({ items: state.items, restoreStatus: state.restoreStatus, schedule: state.schedule, events: state.events,
                rehearsalStatus: state.rehearsalStatus, freeBytes: 500_000_000 });
        if (path === '/system/backups/schedule') {
            state.schedule = body;
            return ok(body);
        }
        if (path === '/system/backups/rehearsal') {
            state.rehearsalStatus = 'PENDING';
            return ok('PENDING', 202);
        }
        if (path.endsWith('/restore')) {
            if (body.confirmation !== 'RESTAURAR')
                return fail(422, 'Digite RESTAURAR');
            state.restoreStatus = 'PENDING';
            return ok('PENDING', 202);
        }
        if (path === '/system/support') {
            const counts = Object.fromEntries(['ABERTO', 'EM_ANDAMENTO', 'AGUARDANDO_CLINICA', 'RESOLVIDO']
                .map(status => [status, state.tickets.filter(ticket => ticket.status === status).length]).filter(([, count]) => count));
            return ok({ counts, items: state.tickets.filter(ticket => ticket.status === (query.get('status') ?? 'ABERTO')).map(ticket => summary(ticket, db.users)).reverse() });
        }
        const ticket = state.tickets.find(item => item.id === Number(path.split('/')[3]));
        if (path.startsWith('/system/support/') && !ticket)
            return fail(404, 'Pedido de ajuda não encontrado.');
        if (path.endsWith('/messages')) {
            ticket.messages.push({ id: ticket.messages.length + 1, fromTeam: true, author: 'Equipe Dental Flow', text: body.text, createdAt: '2026-10-28T09:45:00' });
            Object.assign(ticket, { status: 'AGUARDANDO_CLINICA', unread: true, updatedAt: '2026-10-28T09:45:00' });
            return ok(detail(ticket, db.users));
        }
        if (path.endsWith('/resolve')) {
            Object.assign(ticket, { status: 'RESOLVIDO', unread: true });
            return ok(detail(ticket, db.users));
        }
        if (path.startsWith('/system/support/'))
            return ok(detail(ticket, db.users));
        return undefined;
    };
}
