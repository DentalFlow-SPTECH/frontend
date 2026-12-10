import { LifeBuoy } from 'lucide-react';
import { Alert, Button } from '../../../component/ui/index.js';
import { useHelp } from '../view_model/help_provider.jsx';

// Aviso no Início quando a equipe Dental Flow respondeu um pedido de ajuda da própria pessoa.
export function HelpNotice() {
    const { unread, openHelp } = useHelp();
    if (!unread)
        return null;
    return <Alert tone="info" title={unread === 1 ? 'A equipe Dental Flow respondeu seu pedido de ajuda' : `A equipe Dental Flow respondeu ${unread} pedidos de ajuda`}
        action={<Button variant="secondary" icon={LifeBuoy} onClick={() => openHelp()}>Ver resposta</Button>}/>;
}
