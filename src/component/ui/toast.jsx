import * as Toast from '@radix-ui/react-toast';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import styles from './toast.module.css';

const ToastContext = createContext({ notify() {}, clearGroup() {} });
const icons = { success: CircleCheck, danger: CircleAlert, info: Info };

function Notice({ item, dismiss }) {
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const remaining = useRef(item.description || item.action ? 6500 : 5000);

    // Cada aviso controla a própria duração. O estado de pausa do viewport não afeta avisos novos.
    useEffect(() => {
        if (hovered || focused)
            return;
        const started = performance.now();
        const timeout = window.setTimeout(() => dismiss(item.id), remaining.current);
        return () => {
            window.clearTimeout(timeout);
            remaining.current = Math.max(0, remaining.current - (performance.now() - started));
        };
    }, [dismiss, item.id, hovered, focused]);

    const Icon = icons[item.tone];
    return <Toast.Root data-toast duration={Infinity} className={`${styles.toast} ${styles[item.tone]}`}
        type={item.tone === 'danger' ? 'foreground' : 'background'}
        onOpenChange={open => { if (!open) dismiss(item.id); }}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
        onPointerLeave={() => setHovered(false)} onFocus={() => setFocused(true)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <span className={styles.icon}><Icon aria-hidden="true"/></span>
        <div className={styles.text}>
            <Toast.Title className={styles.title}>{item.title}</Toast.Title>
            {item.description && <Toast.Description className={styles.description}>{item.description}</Toast.Description>}
            {item.action && <Toast.Action altText={item.action.label} className={styles.action} onClick={item.action.onClick}>{item.action.label}</Toast.Action>}
        </div>
        <Toast.Close className={styles.close} aria-label="Fechar aviso"><X aria-hidden="true"/></Toast.Close>
    </Toast.Root>;
}

// Aviso curto no rodapé, como Gmail e WhatsApp, com ação opcional (por exemplo, "Desfazer").
export function ToastProvider({ children }) {
    const [items, setItems] = useState([]);
    const sequence = useRef(0);
    const notify = useCallback(({ title, description, tone = 'success', action, group }) => {
        const item = { id: ++sequence.current, title, description, tone, action, group };
        setItems(list => [...(group ? list.filter(entry => entry.group !== group) : list).slice(-2), item]);
    }, []);
    const dismiss = useCallback(id => setItems(list => list.filter(entry => entry.id !== id)), []);
    const clearGroup = useCallback(group => setItems(list => list.filter(entry => entry.group !== group)), []);
    return <ToastContext.Provider value={{ notify, clearGroup }}>
        <Toast.Provider swipeDirection="down" label="Aviso">
            {children}
            {items.map(item => <Notice key={item.id} item={item} dismiss={dismiss}/>)}
            <Toast.Viewport className={styles.viewport} label="Notificações ({hotkey})"/>
        </Toast.Provider>
    </ToastContext.Provider>;
}

export const useToast = () => useContext(ToastContext).notify;
export const useClearToastGroup = () => useContext(ToastContext).clearGroup;
