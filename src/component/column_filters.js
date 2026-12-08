const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

function fieldValue(column, row) {
    const value = column.value(row);
    return value === '' ? null : value ?? null;
}

function labelFor(column, value) {
    return value === null ? 'Sem informação' : column.format?.(value) ?? String(value);
}

function compareValues(column, left, right, direction = 'asc') {
    if (left === null || right === null)
        return Number(left === null) - Number(right === null);
    const order = column.numeric ? Number(left) - Number(right) : collator.compare(labelFor(column, left), labelFor(column, right));
    return direction === 'desc' ? -order : order;
}

export function columnOptions(rows, column) {
    const values = [...new Set(rows.map(row => fieldValue(column, row)))];
    return values.sort((left, right) => compareValues(column, left, right))
        .map(value => ({ value, label: labelFor(column, value) }));
}

export function applyColumnFilters(rows, columns, selections, order) {
    const active = columns.filter(column => Object.hasOwn(selections, column.label))
        .map(column => ({ column, allowed: new Set(selections[column.label]) }));
    const filtered = active.length
        ? rows.filter(row => active.every(({ column, allowed }) => allowed.has(fieldValue(column, row))))
        : rows;
    const sortedBy = columns.find(column => column.label === order?.label);
    return sortedBy
        ? [...filtered].sort((a, b) => compareValues(sortedBy, fieldValue(sortedBy, a), fieldValue(sortedBy, b), order.direction))
        : filtered;
}
