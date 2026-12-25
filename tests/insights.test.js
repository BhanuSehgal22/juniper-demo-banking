import { describe, expect, it } from 'vitest';
import { monthlyFlow, spendingByCategory } from '../src/lib/insights.js';

const tx = [
  { accountId: 'a', date: '2026-11-03', amountCents: 100000, type: 'deposit', category: 'Income' },
  { accountId: 'a', date: '2026-11-04', amountCents: -2500, type: 'withdrawal', category: 'Dining' },
  { accountId: 'a', date: '2026-12-01', amountCents: -4000, type: 'withdrawal', category: 'Groceries' },
  { accountId: 'a', date: '2026-12-02', amountCents: -1000, type: 'withdrawal', category: 'Dining' },
  { accountId: 'a', date: '2026-12-03', amountCents: -20000, type: 'transfer', category: 'Transfer' },
  { accountId: 'b', date: '2026-12-03', amountCents: 20000, type: 'transfer', category: 'Transfer' },
  { accountId: 'z', date: '2026-12-03', amountCents: -9999, type: 'withdrawal', category: 'Shopping' },
];

describe('insights', () => {
  it('totals money in and out per month, ignoring transfers and other accounts', () => {
    const rows = monthlyFlow(tx, ['a', 'b'], '2026-12-24', 2);
    expect(rows).toEqual([
      { month: '2026-11', inCents: 100000, outCents: 2500, netCents: 97500 },
      { month: '2026-12', inCents: 0, outCents: 5000, netCents: -5000 },
    ]);
  });

  it('groups spending by category, largest first', () => {
    expect(spendingByCategory(tx, ['a', 'b'], '2026-12')).toEqual([
      { category: 'Groceries', cents: 4000, share: 0.8 },
      { category: 'Dining', cents: 1000, share: 0.2 },
    ]);
  });
});
