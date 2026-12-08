import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Funnel, Search, X } from 'lucide-react';
import { normalizeText } from '../format.js';
import { Button, IconButton } from './button.jsx';
import { Checkbox, Input } from './field.jsx';
import styles from './column_filter.module.css';

const optionBatch = 40;

function positionPopup(trigger, popup) {
    const anchor = trigger.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 24);
    const below = window.innerHeight - anchor.bottom - 20;
    const above = anchor.top - 20;
    const opensAbove = below < 340 && above > below;
    popup.style.setProperty('--filter-left', `${Math.max(12, Math.min(anchor.right - width, window.innerWidth - width - 12))}px`);
    popup.style.setProperty('--filter-top', opensAbove ? 'auto' : `${anchor.bottom + 8}px`);
    popup.style.setProperty('--filter-bottom', opensAbove ? `${window.innerHeight - anchor.top + 8}px` : 'auto');
    popup.style.setProperty('--filter-space', `${Math.max(opensAbove ? above : below, 120)}px`);
}

export function ColumnFilter({ column }) {
    const id = useId();
    const trigger = useRef(null);
    const popup = useRef(null);
    const searchField = useRef(null);
    const [open, setOpen] = useState(false);
    const [choices, setChoices] = useState([]);
    const [selection, setSelection] = useState(new Set());
    const [direction, setDirection] = useState(null);
    const [query, setQuery] = useState('');
    const [limit, setLimit] = useState(optionBatch);

    useEffect(() => {
        if (!open)
            return;
        const align = event => {
            if (popup.current && !(event.target instanceof Node && popup.current.contains(event.target)))
                positionPopup(trigger.current, popup.current);
        };
        window.addEventListener('resize', align);
        window.addEventListener('scroll', align, true);
        return () => {
            window.removeEventListener('resize', align);
            window.removeEventListener('scroll', align, true);
        };
    }, [open]);

    function prepare() {
        if (popup.current.matches(':popover-open'))
            return;
        positionPopup(trigger.current, popup.current);
        const available = column.options();
        setChoices(available);
        setSelection(new Set(column.selected ?? available.map(option => option.value)));
        setDirection(column.direction);
        setQuery('');
        setLimit(optionBatch);
    }

    const term = normalizeText(query);
    const matches = choices.filter(option => normalizeText(option.label).includes(term));
    const allChecked = matches.length > 0 && matches.every(option => selection.has(option.value));
    const someChecked = !allChecked && matches.some(option => selection.has(option.value));
    const active = Boolean(column.selected || column.direction);
    const OrderIcon = column.direction === 'asc' ? ArrowUp : column.direction === 'desc' ? ArrowDown : Funnel;

    function toggle(values, checked) {
        setSelection(current => {
            const updated = new Set(current);
            for (const value of values) {
                if (checked)
                    updated.add(value);
                else
                    updated.delete(value);
            }
            return updated;
        });
    }

    function save(clear = false) {
        const includesAll = choices.every(option => selection.has(option.value));
        column.apply(clear || includesAll ? null : [...selection], clear ? null : direction);
        popup.current.hidePopover();
        trigger.current.focus({ preventScroll: true });
    }

    return <>
        <button ref={trigger} type="button" className={styles.trigger} popoverTarget={id} onClick={prepare}
            aria-label={`Filtrar ${column.label}${active ? ' (ativo)' : ''}`}
            aria-controls={id} aria-expanded={open} aria-haspopup="dialog" data-active={active || undefined}>
            <span>{column.label}</span><OrderIcon aria-hidden="true"/>
        </button>
        <div ref={popup} className={styles.popup} id={id} popover="auto" role="dialog" aria-labelledby={`${id}-title`} onToggle={event => {
            const shown = event.newState === 'open';
            setOpen(shown);
            if (shown && window.matchMedia('(pointer: fine)').matches)
                searchField.current.focus({ preventScroll: true });
        }}>
            <div className={styles.heading}>
                <h2 id={`${id}-title`}>Filtrar {column.label.toLocaleLowerCase('pt-BR')}</h2>
                <IconButton label="Fechar filtro" icon={X} popoverTarget={id} popoverTargetAction="hide"/>
            </div>
            <div className={styles.order} role="group" aria-label="Ordenar coluna">
                <Button size="sm" variant={direction === 'asc' ? 'soft' : 'secondary'} aria-pressed={direction === 'asc'} onClick={() => setDirection(direction === 'asc' ? null : 'asc')}>
                    {column.numeric ? 'Menor primeiro' : 'A → Z'}
                </Button>
                <Button size="sm" variant={direction === 'desc' ? 'soft' : 'secondary'} aria-pressed={direction === 'desc'} onClick={() => setDirection(direction === 'desc' ? null : 'desc')}>
                    {column.numeric ? 'Maior primeiro' : 'Z → A'}
                </Button>
            </div>
            <Input ref={searchField} icon={Search} aria-label="Buscar opções" placeholder="Buscar opções" type="search" autoComplete="off" value={query}
                onChange={event => { setQuery(event.target.value); setLimit(optionBatch); }}/>
            <fieldset className={styles.values}>
                <legend>Mostrar na tabela</legend>
                <Checkbox label={term ? 'Selecionar resultados' : 'Selecionar tudo'} checked={allChecked} disabled={!matches.length}
                    ref={element => { if (element) element.indeterminate = someChecked; }}
                    onChange={event => toggle(matches.map(option => option.value), event.target.checked)}/>
                <div className={styles.options}>
                    {matches.slice(0, limit).map(({ value, label }) => <Checkbox key={JSON.stringify(value)} label={label} checked={selection.has(value)}
                        onChange={event => toggle([value], event.target.checked)}/>)}
                    {!matches.length && <p className={styles.empty} role="status">Nenhuma opção encontrada.</p>}
                    {matches.length > limit && <Button size="sm" variant="ghost" onClick={() => setLimit(limit + optionBatch)}>Mostrar mais opções</Button>}
                </div>
            </fieldset>
            <div className={styles.actions}>
                <Button size="sm" variant="secondary" onClick={() => save(true)}>Limpar filtro</Button>
                <Button size="sm" onClick={() => save()}>Aplicar</Button>
            </div>
        </div>
    </>;
}
