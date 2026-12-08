import * as Dialog from '@radix-ui/react-dialog';
import { Hand, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAccountPreferences } from '../view_model/account_preferences_provider.jsx';
import styles from './libras_launcher.module.css';

export function LibrasLauncher() {
    const { preferences } = useAccountPreferences();
    const { pathname } = useLocation();
    if (!preferences.vlibrasEnabled)
        return null;
    const section = pathname.split('/')[1] ?? '';
    const source = `${import.meta.env.BASE_URL}libras/index.html#${encodeURIComponent(section)}`;
    return <Dialog.Root key={section}>
        <Dialog.Trigger asChild><button type="button" className={styles.trigger}><Hand aria-hidden="true"/>VLibras</button></Dialog.Trigger>
        <Dialog.Portal>
            <Dialog.Overlay className={styles.overlay}/>
            <Dialog.Content className={styles.dialog}>
                <div className={styles.heading}>
                    <Dialog.Title>VLibras</Dialog.Title>
                    <Dialog.Close className={styles.close} aria-label="Fechar VLibras"><X aria-hidden="true"/></Dialog.Close>
                </div>
                <Dialog.Description>Abra o tradutor no quadro e selecione uma orientação para vê-la em Libras.</Dialog.Description>
                <iframe src={source} title="Orientações com tradução em Libras" sandbox="allow-scripts" referrerPolicy="no-referrer"/>
            </Dialog.Content>
        </Dialog.Portal>
    </Dialog.Root>;
}
