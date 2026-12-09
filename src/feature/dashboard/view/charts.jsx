import { useState } from 'react';
import { Button, Card, ErrorState, Skeleton } from '../../../component/ui/index.js';
import { brl, moneyShort, monthName } from '../../../component/format.js';
import { monthKey, trendWindow } from '../model/dashboard_model.js';
import styles from './dashboard.module.css';

// Mapa de calor: uma tabela de verdade (dia × hora) com o número em cada célula; a cor só reforça.
export function HeatMap({ heat, month }) {
    const map = heat.map;
    const title = map?.title ?? 'Atendimentos por dia e horário';
    return <Card title={<span id="mapa-de-calor">{title}</span>} className={styles.card}>
        <p className={styles.hint}>Atendimentos em cada dia e horário de {monthName(month)}. Quanto mais escuro, mais cheio.</p>
        {heat.error ? <ErrorState error={heat.error} onRetry={heat.reload}/>
            : !map ? <Skeleton rows={5} height={36}/>
            : !map.total ? <p className={styles.what}>Nenhum atendimento concluído neste mês.</p>
            : <>
                <div className={styles.heatScroll} tabIndex={0} role="region" aria-labelledby="mapa-de-calor">
                    <table className={styles.heat}>
                        <caption className="sr-only">Atendimentos concluídos por dia da semana e hora de início em {monthName(month)}</caption>
                        <thead><tr><td/>{map.hours.map(hour => <th key={hour} scope="col">{hour}h</th>)}</tr></thead>
                        <tbody>{map.rows.map(row => <tr key={row.day}>
                            <th scope="row"><span aria-hidden="true">{row.short}</span><span className="sr-only">{row.name}</span></th>
                            {row.cells.map(cell => <td key={cell.hour} data-level={cell.level}>{cell.value || <span aria-label="nenhum">–</span>}</td>)}
                        </tr>)}</tbody>
                    </table>
                </div>
                <ul className={styles.scale} aria-hidden="true">
                    <li><i data-level="0"/>Nenhum</li><li><i data-level="1"/>Pouco</li><li><i data-level="2"/>Médio</li><li><i data-level="3"/>Cheio</li>
                </ul>
            </>}
    </Card>;
}

// Extrato do mês: uma linha por parte, cada uma com a própria barra (proporção do que entrou).
export function MoneyStatement({ statement }) {
    const width = value => Math.min(Math.max(Number(value) / statement.gross * 100, 0), 100) + '%';
    return <dl className={styles.statement}>
        <div className={styles.line}>
            <dt><b>Entrou</b><small>Tudo que os pacientes pagaram.</small></dt>
            <dd className={styles.track} aria-hidden="true"><i data-part="in" style={{ width: '100%' }}/></dd>
            <dd className={styles.value}>{brl(statement.gross)}</dd>
        </div>
        {statement.outs.map(out => <div className={styles.line} key={out.key}>
            <dt><b><span className={styles.minus} aria-hidden="true">− </span><span className="sr-only">Menos </span>{out.label}</b><small>{out.hint}</small></dt>
            <dd className={styles.track} aria-hidden="true">{out.value != null && <i data-part={out.key} style={{ width: width(out.value) }}/>}</dd>
            <dd className={styles.value}>{out.value == null ? '—' : <><span className={styles.minus} aria-hidden="true">− </span>{brl(out.value)}</>}</dd>
        </div>)}
        <div className={`${styles.line} ${styles.total}`}>
            <dt><b><span aria-hidden="true">= </span>{statement.leftLabel}</b><small>{statement.leftHint}</small></dt>
            <dd className={styles.track} aria-hidden="true"><i data-part="left" style={{ width: width(statement.left) }}/></dd>
            <dd className={styles.value}>{brl(statement.left)}</dd>
        </div>
    </dl>;
}

// Últimos meses: "entrou" com o "sobrou" dentro da mesma coluna, valores escritos no próprio dado.
export function MonthlyTrend({ overview }) {
    const [showTable, setShowTable] = useState(false);
    const { points, title } = trendWindow(overview);
    const forecast = overview.status === 'IN_PROGRESS' ? overview.forecast?.projectedGross : null;
    if (!points.length)
        return <Card title={title} className={styles.card}><p className={styles.what}>Ainda não há mapas do dia para mostrar nesta série.</p></Card>;
    const hasLeft = points.some(point => point.realResult != null);
    const max = Math.max(1, ...points.map(point => Number(point.gross ?? 0)), Number(forecast ?? 0));
    // A coluna mais alta ocupa 85% da área, para o valor escrito acima dela caber sem encostar na legenda.
    const height = value => Math.max(Number(value ?? 0), 0) / max * 85 + '%';
    return <Card title={<span id="titulo-evolucao-mensal">{title}</span>} className={styles.card}>
        <ul className={styles.key} aria-hidden="true">
            <li><i data-part="in"/>Entrou</li>
            {hasLeft && <li><i data-part="left"/>Sobrou</li>}
            {forecast != null && <li><i data-part="forecast"/>Previsão do mês</li>}
        </ul>
        {!showTable && <div className={styles.columns} aria-hidden="true">
            {points.map((point, index) => {
                const last = index === points.length - 1;
                return <div key={monthKey(point)} className={styles.column} data-current={last || undefined}>
                    <div className={styles.slot}>
                        {last && forecast != null && <div className={styles.forecastBar} style={{ height: height(forecast) }}/>}
                        <span className={styles.label}>{point.gross == null ? '—' : moneyShort(point.gross)}</span>
                        <div className={styles.inBar} style={{ height: height(point.gross) }}>
                            {point.realResult != null && <div className={styles.leftBar} style={{ height: Math.min(Math.max(Number(point.realResult), 0) / Math.max(Number(point.gross), 1) * 100, 100) + '%' }}>
                                <span>{moneyShort(point.realResult)}</span>
                            </div>}
                        </div>
                    </div>
                    <span className={styles.monthLabel}>{monthName(point.month).slice(0, 3)}</span>
                </div>;
            })}
        </div>}
        <div id="tabela-tendencia" hidden={!showTable}>
            <div className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="titulo-evolucao-mensal">
                <table className={styles.table}>
                    <caption className="sr-only">Últimos {points.length} meses com mapas do dia</caption>
                    <thead><tr><th scope="col">Mês</th><th scope="col">Entrou</th>{hasLeft && <th scope="col">Sobrou</th>}{forecast != null && <th scope="col">Previsão</th>}</tr></thead>
                    <tbody>{points.map((point, index) => <tr key={monthKey(point)}>
                        <th scope="row">{monthName(point.month)} de {point.year}</th>
                        <td>{point.gross == null ? 'Sem dados' : brl(point.gross)}</td>
                        {hasLeft && <td>{point.realResult == null ? 'Sem dados' : brl(point.realResult)}</td>}
                        {forecast != null && <td>{index === points.length - 1 ? brl(forecast) : '—'}</td>}
                    </tr>)}</tbody>
                </table>
            </div>
        </div>
        <Button className={styles.toggle} variant="ghost" aria-controls="tabela-tendencia" aria-expanded={showTable} onClick={() => setShowTable(value => !value)}>
            {showTable ? 'Ver como gráfico' : 'Ver como tabela'}
        </Button>
    </Card>;
}
