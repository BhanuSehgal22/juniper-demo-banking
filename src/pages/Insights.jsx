import { useMemo, useState } from 'react';
import { monthlyFlow, spendingByCategory } from '../lib/insights.js';
import { formatCents } from '../lib/money.js';
import { formatMonth, monthKey, todayISO } from '../lib/dates.js';

export default function Insights({ data, customer }) {
  const ids = customer.accounts.map((a) => a.id);
  const today = todayISO();
  const months = useMemo(() => monthlyFlow(data.transactions, ids, today, 6), [data.transactions, customer, today]);
  const [month, setMonth] = useState(monthKey(today));
  const spending = useMemo(() => spendingByCategory(data.transactions, ids, month), [data.transactions, customer, month]);
  const spentTotal = spending.reduce((s, r) => s + r.cents, 0);

  return (
    <>
      <h1>Insights</h1>
      <p className="lede">
        Money in, money out and spending for <strong>{customer.name}</strong>, across all of their accounts.
        Transfers between their own accounts are not counted.
      </p>

      <section className="panel" aria-labelledby="flow-heading">
        <h2 id="flow-heading">Monthly money in and money out</h2>
        <FlowChart months={months} />
        <div className="table-wrap">
          <table className="summary">
            <caption className="visually-hidden">Money in, money out and net by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" className="num">Money in</th>
                <th scope="col" className="num">Money out</th>
                <th scope="col" className="num">Net</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{formatMonth(m.month, 'long')}</th>
                  <td className="num money-in">{formatCents(m.inCents)}</td>
                  <td className="num money-out">{formatCents(m.outCents)}</td>
                  <td className="num">{formatCents(m.netCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="spend-heading">
        <div className="panel-head">
          <h2 id="spend-heading">Spending by category</h2>
          <div className="inline-field">
            <label htmlFor="spend-month">Month</label>
            <select id="spend-month" value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m) => <option key={m.month} value={m.month}>{formatMonth(m.month, 'long')}</option>)}
            </select>
          </div>
        </div>
        {spending.length === 0 ? (
          <p className="empty">No spending recorded for {formatMonth(month, 'long')}.</p>
        ) : (
          <>
            <p>Total spending: <strong>{formatCents(spentTotal)}</strong></p>
            <ul className="bars">
              {spending.map((row) => (
                <li key={row.category}>
                  <div className="bar-label">
                    <span>{row.category}</span>
                    <span>{formatCents(row.cents)} <span className="muted">({Math.round(row.share * 100)}%)</span></span>
                  </div>
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ width: `${Math.max(row.share * 100, 1)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

function FlowChart({ months }) {
  const width = 640;
  const height = 280;
  const pad = { top: 16, right: 12, bottom: 40, left: 64 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...months.flatMap((m) => [m.inCents, m.outCents]));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const groupW = innerW / months.length;
  const barW = Math.min(28, groupW / 3);
  const y = (cents) => pad.top + innerH - (cents / top) * innerH;
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);

  const summary = months
    .map((m) => `${formatMonth(m.month, 'long')}: in ${formatCents(m.inCents)}, out ${formatCents(m.outCents)}`)
    .join('; ');

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Bar chart of money in and money out by month. ${summary}`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={pad.left - 8} y={y(v) + 4} textAnchor="end" className="axis-text">{formatCents(v).replace('.00', '')}</text>
          </g>
        ))}
        {months.map((m, i) => {
          const cx = pad.left + groupW * i + groupW / 2;
          return (
            <g key={m.month}>
              <rect x={cx - barW - 2} y={y(m.inCents)} width={barW} height={Math.max(0, pad.top + innerH - y(m.inCents))} className="bar-in">
                <title>{formatMonth(m.month, 'long')} money in: {formatCents(m.inCents)}</title>
              </rect>
              <rect x={cx + 2} y={y(m.outCents)} width={barW} height={Math.max(0, pad.top + innerH - y(m.outCents))} className="bar-out">
                <title>{formatMonth(m.month, 'long')} money out: {formatCents(m.outCents)}</title>
              </rect>
              <text x={cx} y={height - 14} textAnchor="middle" className="axis-text">{formatMonth(m.month)}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="legend">
        <span><i className="swatch swatch-in" aria-hidden="true" /> Money in</span>
        <span><i className="swatch swatch-out" aria-hidden="true" /> Money out</span>
      </figcaption>
    </figure>
  );
}

function niceStep(max) {
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(rough, 1)));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * magnitude >= rough) return m * magnitude;
  }
  return 10 * magnitude;
}
