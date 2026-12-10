import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useQuery } from '../../../component/use_query.js';
import { useToast } from '../../../component/ui/index.js';
import { lastError } from '../../../data/api/last_error.js';
import { browserSummary, screenName, supportTextError } from '../model/support_model.js';

const HelpContext = createContext({ openHelp: () => undefined, unread: 0 });

export const useHelp = () => useContext(HelpContext);

// O "Preciso de ajuda" fica acima das telas: abre pelo menu da conta e pelo aviso de resposta no Início.
export function HelpProvider({ children }) {
    const service = useRepository('support');
    const { user } = useAuth();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [ticketId, setTicketId] = useState(null);
    const [text, setText] = useState('');
    const [reply, setReply] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [screen, setScreen] = useState(null);
    const [failure, setFailure] = useState(null);
    const mine = useQuery(`support:mine:${user?.id}:${user?.clinicId}`, service.mine);
    const detail = useQuery(`support:ticket:${open ? ticketId : 'fechado'}`, () => open && ticketId ? service.get(ticketId) : null);
    const reloadMine = mine.reload;

    const openHelp = useCallback((id = null) => {
        // Nome fixo da tela pela rota: sem título da página (que pode ter o nome de um paciente), endereço nem filtros.
        setScreen(screenName(window.location.hash.replace(/^#/, '').split('?')[0] || window.location.pathname));
        setFailure(lastError());
        setError(null);
        setTicketId(id);
        setOpen(true);
    }, []);

    const value = useMemo(() => ({
        openHelp,
        unread: mine.data?.unread ?? 0,
        panel: {
            open, ticketId, text, reply, error, busy, mine, detail,
            context: { screen, version: import.meta.env.VITE_APP_VERSION || 'local', browser: browserSummary(navigator.userAgent), lastError: failure },
            setOpen(next) {
                setOpen(next);
                if (!next) {
                    setTicketId(null);
                    reloadMine();
                }
            },
            setText: next => { setText(next); setError(null); },
            setReply: next => { setReply(next); setError(null); },
            show(id) {
                setError(null);
                setTicketId(id);
            },
            back() {
                setTicketId(null);
                setReply('');
                reloadMine();
            },
            async send(context) {
                const problem = supportTextError(text);
                if (problem)
                    return setError(problem);
                setBusy(true);
                try {
                    const created = await service.open({ text, ...context });
                    setText('');
                    setTicketId(created.summary.id);
                    reloadMine();
                    toast({ title: 'Pedido enviado', description: 'A equipe Dental Flow responde por aqui.' });
                }
                catch (failure) { setError(failure.message); }
                finally { setBusy(false); }
            },
            async answer() {
                const problem = supportTextError(reply);
                if (problem)
                    return setError(problem);
                setBusy(true);
                try {
                    await service.reply(ticketId, reply);
                    setReply('');
                    detail.reload();
                    toast({ title: 'Resposta enviada' });
                }
                catch (failure) { setError(failure.message); }
                finally { setBusy(false); }
            },
        },
    }), [openHelp, mine, detail, open, ticketId, text, reply, error, busy, screen, failure, reloadMine, service, toast]);
    return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
}
