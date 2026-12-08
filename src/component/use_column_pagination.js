import { useState } from 'react';
import { applyColumnFilters, columnOptions } from './column_filters.js';
import { usePagination } from './use_pagination.js';

const defaultView = { selections: {}, order: null };

export function useColumnPagination({ rows, columns, size, scope = 'list', source = rows }) {
    const [views, setViews] = useState({});
    const { selections, order } = views[scope] ?? defaultView;
    const pager = usePagination(applyColumnFilters(rows, columns, selections, order), size);

    function update(change) {
        setViews(current => ({ ...current, [scope]: change(current[scope] ?? defaultView) }));
        pager.setPage(1);
    }

    const controls = Object.fromEntries(columns.map(column => [column.label, {
        label: column.label,
        numeric: column.numeric,
        selected: selections[column.label],
        direction: order?.label === column.label ? order.direction : null,
        options: () => columnOptions(source, column),
        apply(values, direction) {
            update(current => {
                const next = { ...current.selections };
                if (values === null)
                    delete next[column.label];
                else
                    next[column.label] = values;
                const nextOrder = direction ? { label: column.label, direction }
                    : current.order?.label === column.label ? null : current.order;
                return { selections: next, order: nextOrder };
            });
        },
    }]));

    return {
        pager, controls, active: Object.keys(selections).length > 0,
        order, clear: () => update(() => defaultView),
    };
}
