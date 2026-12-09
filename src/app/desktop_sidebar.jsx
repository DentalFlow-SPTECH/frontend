import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BriefcaseBusiness, ChevronDown, House, PanelLeftClose, PanelLeftOpen, Stethoscope } from 'lucide-react';
import styles from './desktop_sidebar.module.css';

function Destination({ item: { to, label, icon: Icon }, compact }) {
    return <NavLink className={styles.destination} to={to} aria-label={label} title={compact ? label : undefined}>
        <Icon aria-hidden="true"/><span>{label}</span>
    </NavLink>;
}

function NavigationGroup({ id, label, icon: Icon, items, compact }) {
    const { pathname } = useLocation();
    const [expanded, setExpanded] = useState(true);
    const current = items.some(item => pathname === item.to || pathname.startsWith(item.to + '/'));
    if (!items.length)
        return null;
    return <section className={styles.group} aria-label={label}>
        <button type="button" className={styles.groupToggle} aria-expanded={expanded}
            aria-controls={id} aria-label={label} title={compact ? label : undefined}
            data-current={current || undefined} onClick={() => setExpanded(open => !open)}>
            <Icon aria-hidden="true"/><span>{label}</span><ChevronDown className={styles.caret} aria-hidden="true"/>
        </button>
        <div className={styles.children} id={id} hidden={!expanded}>
            {items.map(item => <Destination key={item.to} item={item} compact={compact}/>)}
        </div>
    </section>;
}

const home = { to: '/hoje', label: 'Início', icon: House };

export function DesktopSidebar({ tabs, management, brand, account, clinicControl }) {
    const [compact, setCompact] = useState(false);
    const SidebarIcon = compact ? PanelLeftOpen : PanelLeftClose;
    const toggleLabel = compact ? 'Expandir menu lateral' : 'Recolher menu lateral';
    return <aside className={styles.rail} data-compact={compact || undefined}>
        <div className={styles.header}>
            {brand}
            <button type="button" className={styles.toggle} aria-label={toggleLabel} title={toggleLabel}
                aria-expanded={!compact} aria-controls="navegacao-lateral" onClick={() => setCompact(value => !value)}>
                <SidebarIcon aria-hidden="true"/><span aria-hidden="true">{compact ? 'Expandir' : 'Recolher'}</span>
            </button>
        </div>
        <nav className={styles.nav} id="navegacao-lateral" aria-label="Navegação principal">
            <div className={styles.home}><Destination item={home} compact={compact}/></div>
            <div className={styles.groups}>
                {clinicControl?.(compact)}
                <NavigationGroup id="menu-atendimento" label="Atendimento" icon={Stethoscope}
                    items={tabs.filter(item => item.to !== home.to)} compact={compact}/>
                <NavigationGroup id="menu-gestao" label="Gestão" icon={BriefcaseBusiness} items={management} compact={compact}/>
            </div>
        </nav>
        <div className={styles.account}>{account}</div>
    </aside>;
}
