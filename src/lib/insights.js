// Summaries for the Insights page. Transfers between a customer's own accounts
// are left out, because moving money between your own accounts is neither
// income nor spending.

import { addMonths, monthKey } from './dates.js';

/** Money in and money out for each of the last `count` months, ending with the current month. */
export function monthlyFlow(transactions, accountIds, today, count = 6) {
  const ids = new Set(accountIds);
  const end = monthKey(today);
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) months.push(addMonths(end, -i));
  const byMonth = new Map(months.map((m) => [m, { month: m, inCents: 0, outCents: 0 }]));
  for (const t of transactions) {
    if (!ids.has(t.accountId) || t.type === 'transfer') continue;
    const row = byMonth.get(monthKey(t.date));
    if (!row) continue;
    if (t.amountCents > 0) row.inCents += t.amountCents;
    else row.outCents += -t.amountCents;
  }
  return months.map((m) => {
    const row = byMonth.get(m);
    return { ...row, netCents: row.inCents - row.outCents };
  });
}

/** Spending by category for one month ("YYYY-MM"), largest first. */
export function spendingByCategory(transactions, accountIds, month) {
  const ids = new Set(accountIds);
  const totals = new Map();
  for (const t of transactions) {
    if (!ids.has(t.accountId) || t.type === 'transfer' || t.amountCents >= 0) continue;
    if (monthKey(t.date) !== month) continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + -t.amountCents);
  }
  const total = [...totals.values()].reduce((a, b) => a + b, 0);
  return [...totals.entries()]
    .map(([category, cents]) => ({ category, cents, share: total ? cents / total : 0 }))
    .sort((a, b) => b.cents - a.cents || a.category.localeCompare(b.category));
}
