import { useState } from 'react';
import { Button, Card } from '../../../component/ui/index.js';
import { brl, moneyShort, monthName } from '../../../component/format.js';
import { monthKey, trendScale, trendTitle } from '../model/dashboard_model.js';
import styles from './dashboard.module.css';

function Bars({ points, forecast }) {
    const { min, max, ticks } = trendScale(points, forecast);
    const position = value => (Number(value) - min) / (max - min) * 100;
    const barStyle = value => ({ height: Math.abs(position(value) - position(0)) + '%', bottom: position(Math.min(Number(value), 0)) + '%' });
    return <div className={styles.chart} aria-hidden="true">
        <div className={styles.plot}>
            {ticks.map(tick => <div key={tick} className={styles.tick} data-zero={tick === 0} style={{ bottom: position(tick) + '%' }}>
                <span>{moneyShort(tick)}</span>
            </div>)}
            <div className={styles.columns} style={{ '--month-count': points.length }}>
                {points.map((point, index) => <div className={styles.column} key={monthKey(point)} data-older={index < points.length - 6}>
                    <div className={styles.barSlot}>
                        {forecast != null && index === points.length - 1 && <span className={styles.projectedBar} style={barStyle(forecast)}/>}
                        {point.gross != null && <span className={styles.grossBar} style={barStyle(point.gross)}/>}
                    </div>
                    <div className={styles.barSlot}>{point.realResult != null && <span className={styles.resultBar} style={barStyle(point.realResult)}/>}</div>
                    <span className={styles.monthTick}>{monthName(point.month).slice(0, 3)}</span>
                </div>)}
            </div>
        </div>
    </div>;
}

export function OverviewTrend({ overview }) {
    const [showTable, setShowTable] = useState(false);
    const points = overview.trend;
    const forecast = overview.forecast?.projectedGross;
    const title = trendTitle(overview);
    const hasData = points.some(point => point.gross != null || point.realResult != null);
    if (!hasData)
        return <Card title={title} className={styles.card}><p className={styles.note}>Ainda não há mapas do dia para mostrar nesta série.</p></Card>;
    return <Card title={<span id="titulo-evolucao-mensal">{title}</span>} className={styles.card}>
        {!showTable && <Bars points={points} forecast={forecast}/>}
        <div id="tabela-tendencia" hidden={!showTable}>
            <div className={styles.tableScroll} tabIndex={0} role="region" aria-labelledby="titulo-evolucao-mensal">
                <table className={styles.table}>
                    <caption className="sr-only">Últimos {points.length} meses do período selecionado</caption>
                    <thead><tr><th scope="col">Mês</th><th scope="col">Faturamento</th><th scope="col">Resultado real</th>{forecast != null && <th scope="col">Previsão</th>}</tr></thead>
                    <tbody>{points.map((point, index) => <tr key={monthKey(point)}>
                        <th scope="row">{monthName(point.month)} de {point.year}</th>
                        <td>{point.gross == null ? 'Sem dados' : brl(point.gross)}</td>
                        <td>{point.realResult == null ? 'Sem dados' : brl(point.realResult)}</td>
                        {forecast != null && <td>{index === points.length - 1 ? brl(forecast) : '—'}</td>}
                    </tr>)}</tbody>
                </table>
            </div>
        </div>
        <div className={styles.chartFooter}>
            {!showTable && <ul className={styles.legend}>
                <li><i className={styles.grossKey} aria-hidden="true"/>Faturamento</li>
                {!overview.dentistId && <li><i className={styles.resultKey} aria-hidden="true"/>Resultado real</li>}
                {forecast != null && <li><i className={styles.projectedKey} aria-hidden="true"/>Previsão</li>}
            </ul>}
            <Button className={styles.action} variant="ghost" aria-controls="tabela-tendencia" aria-expanded={showTable} onClick={() => setShowTable(value => !value)}>
                {showTable ? 'Ver como gráfico' : 'Ver como tabela'}
            </Button>
        </div>
    </Card>;
}
