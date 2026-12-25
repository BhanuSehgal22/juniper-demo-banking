import { describe, expect, it } from 'vitest';
import {
  balanceOf,
  deposit,
  withdraw,
  transfer,
  reconcile,
  filterTransactions,
  runningBalances,
} from '../src/lib/ledger.js';
import { createSampleState } from '../src/lib/sampleData.js';

const CHECKING = 'a-rowan-checking';
const SAVINGS = 'a-rowan-savings';

function fresh() {
  return createSampleState(new Date(2026, 11, 24));
}

describe('sample data', () => {
  it('is internally consistent', () => {
    expect(reconcile(fresh())).toEqual({ ok: true, problems: [] });
  });

  it('uses dates relative to today and never future dates', () => {
    const state = createSampleState(new Date(2027, 2, 3));
    const dates = state.transactions.map((t) => t.date).sort();
    expect(dates[dates.length - 1] <= '2027-03-03').toBe(true);
    expect(dates.some((d) => d.startsWith('2027-03'))).toBe(true);
    expect(reconcile(state).ok).toBe(true);
  });

  it('stays consistent on the first day of a month', () => {
    expect(reconcile(createSampleState(new Date(2027, 0, 1))).ok).toBe(true);
  });
});

describe('balances', () => {
  it('are the sum of the ledger entries', () => {
    const state = fresh();
    const expected = state.transactions.filter((t) => t.accountId === CHECKING).reduce((s, t) => s + t.amountCents, 0);
    expect(balanceOf(state.transactions, CHECKING)).toBe(expected);
  });

  it('running balance ends at the current balance', () => {
    const state = fresh();
    const running = [...runningBalances(state.transactions, SAVINGS).values()];
    expect(running[running.length - 1]).toBe(balanceOf(state.transactions, SAVINGS));
  });
});

describe('deposit', () => {
  it('adds money and increases the balance by exactly that amount', () => {
    const state = fresh();
    const before = balanceOf(state.transactions, CHECKING);
    const result = deposit(state, { accountId: CHECKING, amountCents: 2550, description: 'Gift', category: 'Income', date: '2026-12-24' });
    expect(result.ok).toBe(true);
    expect(balanceOf(result.state.transactions, CHECKING)).toBe(before + 2550);
    expect(state.transactions.length + 1).toBe(result.state.transactions.length);
  });

  it('rejects invalid amounts and unknown accounts', () => {
    const state = fresh();
    expect(deposit(state, { accountId: CHECKING, amountCents: 0, date: '2026-12-24' }).ok).toBe(false);
    expect(deposit(state, { accountId: CHECKING, amountCents: 10.5, date: '2026-12-24' }).ok).toBe(false);
    expect(deposit(state, { accountId: 'nope', amountCents: 100, date: '2026-12-24' }).ok).toBe(false);
    expect(deposit(state, { accountId: CHECKING, amountCents: 100, date: '2026-02-30' }).ok).toBe(false);
  });
});

describe('withdraw', () => {
  it('removes money', () => {
    const state = fresh();
    const before = balanceOf(state.transactions, CHECKING);
    const result = withdraw(state, { accountId: CHECKING, amountCents: 1000, date: '2026-12-24' });
    expect(result.ok).toBe(true);
    expect(balanceOf(result.state.transactions, CHECKING)).toBe(before - 1000);
  });

  it('allows withdrawing the whole balance down to zero', () => {
    const state = fresh();
    const before = balanceOf(state.transactions, SAVINGS);
    const result = withdraw(state, { accountId: SAVINGS, amountCents: before, date: '2026-12-24' });
    expect(result.ok).toBe(true);
    expect(balanceOf(result.state.transactions, SAVINGS)).toBe(0);
  });

  it('blocks an overdraft and leaves the ledger unchanged', () => {
    const state = fresh();
    const before = balanceOf(state.transactions, SAVINGS);
    const result = withdraw(state, { accountId: SAVINGS, amountCents: before + 1, date: '2026-12-24' });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('Not enough money');
    expect(result.state).toBeUndefined();
  });

  it('blocks a back-dated withdrawal that would have overdrawn the account earlier', () => {
    let state = { customers: [{ id: 'c', name: 'Test', accounts: [{ id: 'x', name: 'Checking', type: 'checking', last4: '0001' }] }], transactions: [] };
    state = deposit(state, { accountId: 'x', amountCents: 1000, date: '2026-12-01' }).state;
    state = withdraw(state, { accountId: 'x', amountCents: 800, date: '2026-12-05' }).state;
    state = deposit(state, { accountId: 'x', amountCents: 5000, date: '2026-12-10' }).state;
    // Balance today is $52.00, but on Dec 2 only $10.00 was there.
    const result = withdraw(state, { accountId: 'x', amountCents: 3000, date: '2026-12-02' });
    expect(result.ok).toBe(false);
    expect(reconcile(state).ok).toBe(true);
  });
});

describe('transfer', () => {
  it('updates both accounts together and keeps the total the same', () => {
    const state = fresh();
    const from = balanceOf(state.transactions, CHECKING);
    const to = balanceOf(state.transactions, SAVINGS);
    const result = transfer(state, { fromAccountId: CHECKING, toAccountId: SAVINGS, amountCents: 12345, date: '2026-12-24' });
    expect(result.ok).toBe(true);
    expect(balanceOf(result.state.transactions, CHECKING)).toBe(from - 12345);
    expect(balanceOf(result.state.transactions, SAVINGS)).toBe(to + 12345);
    const added = result.state.transactions.slice(state.transactions.length);
    expect(added).toHaveLength(2);
    expect(added[0].transferId).toBe(added[1].transferId);
    expect(added[0].amountCents + added[1].amountCents).toBe(0);
    expect(reconcile(result.state).ok).toBe(true);
  });

  it('blocks transfers to the same account, unknown accounts and overdrafts', () => {
    const state = fresh();
    expect(transfer(state, { fromAccountId: CHECKING, toAccountId: CHECKING, amountCents: 100, date: '2026-12-24' }).ok).toBe(false);
    expect(transfer(state, { fromAccountId: CHECKING, toAccountId: 'missing', amountCents: 100, date: '2026-12-24' }).ok).toBe(false);
    const tooMuch = balanceOf(state.transactions, CHECKING) + 1;
    const result = transfer(state, { fromAccountId: CHECKING, toAccountId: SAVINGS, amountCents: tooMuch, date: '2026-12-24' });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('not made');
  });
});

describe('reconcile', () => {
  it('detects a transfer with a missing side', () => {
    const state = fresh();
    const broken = { ...state, transactions: state.transactions.filter((t, i, all) => {
      const first = all.find((x) => x.type === 'transfer');
      return t !== first;
    }) };
    expect(reconcile(broken).ok).toBe(false);
  });
});

describe('filterTransactions', () => {
  it('searches descriptions and filters by type and category', () => {
    const state = fresh();
    const ids = [CHECKING, SAVINGS];
    const groceries = filterTransactions(state.transactions, { accountIds: ids, search: 'groceries' });
    expect(groceries.length).toBeGreaterThan(0);
    expect(groceries.every((t) => t.description.toLowerCase().includes('groceries'))).toBe(true);

    const transfers = filterTransactions(state.transactions, { accountIds: ids, type: 'transfer' });
    expect(transfers.every((t) => t.type === 'transfer')).toBe(true);

    const dining = filterTransactions(state.transactions, { accountIds: ids, category: 'Dining' });
    expect(dining.every((t) => t.category === 'Dining')).toBe(true);
  });

  it('returns newest first and respects date limits', () => {
    const state = fresh();
    const rows = filterTransactions(state.transactions, { accountIds: [CHECKING], from: '2026-12-01', to: '2026-12-24' });
    expect(rows.every((t) => t.date >= '2026-12-01' && t.date <= '2026-12-24')).toBe(true);
    for (let i = 1; i < rows.length; i += 1) expect(rows[i - 1].date >= rows[i].date).toBe(true);
  });
});
