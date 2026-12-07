import { useState } from 'react';
import Reveal from '../components/Reveal.jsx';

/** A chart card that can also show its numbers as a plain table (exact values, and friendlier for screen readers). */
export function Card({ title, table, wide, t, children, action }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Reveal className={`viz${wide ? ' wide' : ''}`} y={16}>
      <div className="viz-head">
        <h3>{title}</h3>
        <div className="viz-tools">
          {action}
          {table && <button type="button" className="viz-toggle" aria-pressed={asTable} onClick={() => setAsTable(v => !v)}>{asTable ? t('chart') : t('table')}</button>}
        </div>
      </div>
      {asTable && table ? (
        <div className="viz-table"><table>
          <thead><tr>{table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
          <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody>
        </table></div>
      ) : children}
    </Reveal>
  );
}

/** Stacked columns, one per period; `series` = [{ key, color, label }]. */
export function Columns({ data, series, label, height = 220 }) {
  const max = Math.max(1, ...data.map(d => series.reduce((s, x) => s + d[x.key], 0)));
  return (
    <>
      <div className="cols" role="img" aria-label={label} style={{ height, gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
        {data.map(d => {
          const total = series.reduce((s, x) => s + d[x.key], 0);
          return (
            <div className="col" key={d.key} title={`${d.label}: ${total}`}>
              <span className="col-n">{total || ''}</span>
              <div className="col-bar" style={{ height: `${(total / max) * 100}%` }}>
                {[...series].reverse().map(x => d[x.key] > 0 && <i key={x.key} style={{ flex: d[x.key], background: `var(${x.color})` }} />)}
              </div>
              <span className="col-l">{d.label}</span>
            </div>
          );
        })}
      </div>
      <Legend series={series} />
    </>
  );
}

export const Legend = ({ series }) => (
  <div className="legend">{series.map(x => <span key={x.key}><i style={{ background: `var(${x.color})` }} />{x.label}</span>)}</div>
);

/** Horizontal bars; each item { name, value, part?, color? }. `part` paints the share inside the bar (e.g. unsafe acts). */
export function Bars({ items, onPick, empty = '—' }) {
  const max = Math.max(1, ...items.map(i => i.value));
  if (!items.length) return <p className="none">{empty}</p>;
  return (
    <ul className="bars">
      {items.map(i => {
        const inner = (
          <>
            <span className="bar-l" dir="auto" title={i.name}>{i.name}</span>
            <span className="bar-t"><i style={{ width: `${(i.value / max) * 100}%`, background: i.color ? `var(${i.color})` : undefined }}>
              {i.part != null && <b style={{ width: `${i.value ? (i.part / i.value) * 100 : 0}%` }} />}
            </i></span>
            <span className="bar-n">{i.value}</span>
          </>
        );
        return <li key={i.name}>{onPick ? <button type="button" onClick={() => onPick(i.name)}>{inner}</button> : <div className="bar-row">{inner}</div>}</li>;
      })}
    </ul>
  );
}

/** Donut for a share out of 100 (closure rate, unsafe share). */
export function Ring({ value, color, label }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 100 100" role="img" aria-label={`${label}: ${value}%`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--soft-2)" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={`var(${color})`} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
    </svg>
  );
}
