import { CalendarCheck, ChevronDown, ChevronRight, ClipboardList, DatabaseBackup, FileText, ListTodo, Package, Phone, Receipt, ShieldX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Panel } from '../../../component/ui/index.js';
import { numberLabel } from '../../../component/format.js';
import { useTodoViewModel } from '../view_model/use_dashboard_view_model.js';
import { RecallList } from './overview_details.jsx';
import styles from './dashboard.module.css';

const icons = { maps: ClipboardList, appointments: CalendarCheck, stock: Package, vouchers: Receipt, claims: ShieldX, documents: FileText };

// Tarefas fora da agenda do dia. No computador ficam abertas; no celular, uma linha que abre a lista.
export function TodoStrip() {
    const vm = useTodoViewModel();
    if (!vm.enabled || !vm.count)
        return null;
    const label = numberLabel(vm.count) + (vm.count === 1 ? ' item' : ' itens');
    return <section className={styles.todo} aria-labelledby="para-resolver" data-open={vm.open || undefined}>
        <h2 id="para-resolver" className={styles.todoHead}>
            <span className={styles.todoTitle}><ListTodo aria-hidden="true"/>Para resolver <small>{label}</small></span>
            <button type="button" className={styles.todoToggle} aria-expanded={vm.open} aria-controls="lista-para-resolver" onClick={() => vm.setOpen(open => !open)}>
                <ListTodo aria-hidden="true"/>Para resolver <small>{label}</small><ChevronDown aria-hidden="true" className={styles.todoChevron}/>
            </button>
        </h2>
        <ul id="lista-para-resolver" className={styles.todoList}>
            {vm.backupFailed && <li className={styles.todoWarn}><DatabaseBackup aria-hidden="true"/>A cópia de segurança de ontem não foi concluída. Avise a equipe técnica.</li>}
            {vm.items.map(item => {
                const Icon = icons[item.type];
                return <li key={item.type + item.title}><Link to={item.to} data-kind={item.type}><Icon aria-hidden="true"/>{item.title}<ChevronRight aria-hidden="true"/></Link></li>;
            })}
            {vm.recall > 0 && <li><button type="button" data-kind="recall" onClick={() => vm.setRecallOpen(true)}>
                <Phone aria-hidden="true"/>{numberLabel(vm.recall)} {vm.recall === 1 ? 'paciente para chamar de volta' : 'pacientes para chamar de volta'}<ChevronRight aria-hidden="true"/>
            </button></li>}
        </ul>
        <Panel open={vm.recallOpen} onOpenChange={vm.setRecallOpen} title="Pacientes para chamar de volta">
            {vm.recallOpen && <RecallList/>}
        </Panel>
    </section>;
}
