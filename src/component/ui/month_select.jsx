import { monthName } from '../format.js';
import { Field, Select } from './field.jsx';

const monthNumbers = Array.from({ length: 12 }, (_, index) => index + 1);

export function MonthSelect({ label, value, onChange }) {
    const year = Number(value.slice(0, 4));
    return <Field label={label}>
        <Select value={value} onChange={event => onChange(event.target.value)}>
            {year > 1901 && <option value={`${year - 1}-12`}>Ver {year - 1}</option>}
            {monthNumbers.map(month => <option key={month} value={`${year}-${String(month).padStart(2, '0')}`}>
                {`${monthName(month)} de ${year}`}
            </option>)}
            {year < 2100 && <option value={`${year + 1}-01`}>Ver {year + 1}</option>}
        </Select>
    </Field>;
}
