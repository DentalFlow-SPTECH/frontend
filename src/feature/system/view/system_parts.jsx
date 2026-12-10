import { dateShort } from '../../../component/format.js';
import styles from './system.module.css';

// Peças comuns às abas da Administração do sistema.
export const units = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const dateTime = value => `${dateShort(value)} ${value.slice(11, 16)}`;

export function bytes(size) {
    if (size == null)
        return '—';
    if (size >= 1024 ** 3)
        return `${units.format(size / 1024 ** 3)} GB`;
    if (size >= 1024 ** 2)
        return `${units.format(size / 1024 ** 2)} MB`;
    return `${units.format(size / 1024)} KB`;
}

export function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Rows({ columns, rows, empty }) {
    if (!rows.length)
        return <p>{empty}</p>;
    return <table className={styles.table} role="table">
        <thead role="rowgroup"><tr role="row">{columns.map(column => <th scope="col" role="columnheader" key={column}>{column}</th>)}</tr></thead>
        <tbody role="rowgroup">{rows.map(row => <tr role="row" key={row.key}>{row.cells.map((cell, index) => <td key={columns[index]} role="cell">
            <span className={styles.mobileLabel} aria-hidden="true">{columns[index]}</span>{cell}</td>)}</tr>)}</tbody>
    </table>;
}
