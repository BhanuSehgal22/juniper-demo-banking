// The ledger is the single source of truth. Every balance is the sum of the
// signed amounts of that account's transactions; balances are never stored.
// A transfer is two ledger entries (one negative, one positive) that share a
// transferId and are always added together.

import { formatCents, MAX_AMOUNT_CENTS } from './money.js';
import { isValidISODate } from './dates.js';

export const CATEGORIES = [
  'Income',
  'Groceries',
  'Dining',
  'Transport',
  'Housing',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Transfer',
  'Other',
];

export function findAccount(state, accountId) {
  for (const customer of state.customers) {
    const account = customer.accounts.find((a) => a.id === accountId);
    if (account) return { account, customer };
  }
  return null;
}

export function accountLabel(account) {
  return `${account.name} ••${account.last4}`;
}

/** Balance in cents: the sum of every ledger entry for the account. */
export function balanceOf(transactions, accountId) {
  let total = 0;
  for (const t of transactions) {
    if (t.accountId === accountId) total += t.amountCents;
  }
  return total;
}

/** Balance after each transaction, keyed by transaction id, in date order. */
export function runningBalances(transactions, accountId) {
  const rows = transactions
    .filter((t) => t.accountId === accountId)
    .slice()
    .sort(compareChronological);
  const result = new Map();
  let running = 0;
  for (const t of rows) {
    running += t.amountCents;
    result.set(t.id, running);
  }
  return result;
}

export function compareChronological(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return (a.seq ?? 0) - (b.seq ?? 0);
}

export function compareNewestFirst(a, b) {
  return -compareChronological(a, b);
}

function checkAmount(amountCents) {
  if (!Number.isInteger(amountCents)) return 'Enter a valid amount.';
  if (amountCents <= 0) return 'Enter an amount greater than zero.';
  if (amountCents > MAX_AMOUNT_CENTS) return 'Enter an amount of $1,000,000.00 or less.';
  return null;
}

function cleanText(value, fallback, max = 80) {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return (text || fallback).slice(0, max);
}

function nextSeq(transactions) {
  return transactions.reduce((max, t) => Math.max(max, t.seq ?? 0), 0) + 1;
}

function makeId(prefix, seq) {
  return `${prefix}-${seq}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateCommon({ state, accountId, amountCents, date }) {
  const found = findAccount(state, accountId);
  if (!found) return { error: 'Choose an account.' };
  const amountError = checkAmount(amountCents);
  if (amountError) return { error: amountError };
  if (!isValidISODate(date)) return { error: 'Choose a valid date.' };
  return { found };
}

/**
 * Lowest balance an account reaches on or after `date`, counting a new entry
 * placed on `date`. Used so a back-dated withdrawal cannot make the account
 * negative on a later day, even if today's balance looks high enough.
 */
function lowestBalanceFrom(transactions, accountId, date, newAmountCents) {
  const rows = transactions.filter((t) => t.accountId === accountId);
  // A new entry gets the next sequence number, so on the same day it comes last.
  const candidate = { date, seq: nextSeq(transactions), amountCents: newAmountCents, isNew: true };
  const merged = [...rows, candidate].sort(compareChronological);
  let running = 0;
  let lowest = Infinity;
  let seen = false;
  for (const t of merged) {
    running += t.amountCents;
    if (t.isNew) seen = true;
    if (seen) lowest = Math.min(lowest, running);
  }
  return lowest;
}

/** Add money to an account. Returns { ok, state, message } or { ok: false, error }. */
export function deposit(state, { accountId, amountCents, description, category, date }) {
  const { error, found } = validateCommon({ state, accountId, amountCents, date });
  if (error) return { ok: false, error };
  const seq = nextSeq(state.transactions);
  const entry = {
    id: makeId('t', seq),
    seq,
    accountId,
    date,
    description: cleanText(description, 'Deposit'),
    category: CATEGORIES.includes(category) && category !== 'Transfer' ? category : 'Income',
    amountCents,
    type: 'deposit',
  };
  return {
    ok: true,
    state: { ...state, transactions: [...state.transactions, entry] },
    message: `Deposited ${formatCents(amountCents)} into ${accountLabel(found.account)}.`,
  };
}

/** Take money out of an account. Blocked if it would make the balance negative. */
export function withdraw(state, { accountId, amountCents, description, category, date }) {
  const { error, found } = validateCommon({ state, accountId, amountCents, date });
  if (error) return { ok: false, error };
  const balance = balanceOf(state.transactions, accountId);
  const lowest = lowestBalanceFrom(state.transactions, accountId, date, -amountCents);
  if (amountCents > balance || lowest < 0) {
    const available = Math.max(0, Math.min(balance, lowest + amountCents));
    const when = lowest < 0 && amountCents <= balance ? ` On or after ${date}, the lowest balance is ${formatCents(available)}.` : '';
    return {
      ok: false,
      error: `Not enough money in ${accountLabel(found.account)}. The available balance is ${formatCents(balance)}.${when} This withdrawal of ${formatCents(amountCents)} was not made.`,
    };
  }
  const seq = nextSeq(state.transactions);
  const entry = {
    id: makeId('t', seq),
    seq,
    accountId,
    date,
    description: cleanText(description, 'Withdrawal'),
    category: CATEGORIES.includes(category) && category !== 'Transfer' && category !== 'Income' ? category : 'Other',
    amountCents: -amountCents,
    type: 'withdrawal',
  };
  return {
    ok: true,
    state: { ...state, transactions: [...state.transactions, entry] },
    message: `Withdrew ${formatCents(amountCents)} from ${accountLabel(found.account)}.`,
  };
}

/**
 * Move money between two accounts. Both ledger entries are created together,
 * and the new state is only returned if both are valid, so one side can never
 * change without the other.
 */
export function transfer(state, { fromAccountId, toAccountId, amountCents, note, date }) {
  const from = findAccount(state, fromAccountId);
  const to = findAccount(state, toAccountId);
  if (!from) return { ok: false, error: 'Choose the account to transfer from.' };
  if (!to) return { ok: false, error: 'Choose the account to transfer to.' };
  if (fromAccountId === toAccountId) return { ok: false, error: 'Choose two different accounts.' };
  const amountError = checkAmount(amountCents);
  if (amountError) return { ok: false, error: amountError };
  if (!isValidISODate(date)) return { ok: false, error: 'Choose a valid date.' };

  const balance = balanceOf(state.transactions, fromAccountId);
  const lowest = lowestBalanceFrom(state.transactions, fromAccountId, date, -amountCents);
  if (amountCents > balance || lowest < 0) {
    const available = Math.max(0, Math.min(balance, lowest + amountCents));
    const when = lowest < 0 && amountCents <= balance ? ` On or after ${date}, the lowest balance is ${formatCents(available)}.` : '';
    return {
      ok: false,
      error: `Not enough money in ${accountLabel(from.account)}. The available balance is ${formatCents(balance)}.${when} This transfer of ${formatCents(amountCents)} was not made.`,
    };
  }

  const seq = nextSeq(state.transactions);
  const transferId = makeId('x', seq);
  const memo = cleanText(note, '', 60);
  const out = {
    id: makeId('t', seq),
    seq,
    accountId: fromAccountId,
    date,
    description: `Transfer to ${accountLabel(to.account)}${memo ? ` – ${memo}` : ''}`,
    category: 'Transfer',
    amountCents: -amountCents,
    type: 'transfer',
    transferId,
    counterpartyAccountId: toAccountId,
  };
  const incoming = {
    ...out,
    id: makeId('t', seq + 1),
    seq: seq + 1,
    accountId: toAccountId,
    description: `Transfer from ${accountLabel(from.account)}${memo ? ` – ${memo}` : ''}`,
    amountCents,
    counterpartyAccountId: fromAccountId,
  };
  return {
    ok: true,
    state: { ...state, transactions: [...state.transactions, out, incoming] },
    message: `Transferred ${formatCents(amountCents)} from ${accountLabel(from.account)} to ${accountLabel(to.account)}.`,
  };
}

/**
 * Check that the ledger is internally consistent:
 * - every amount is a non-zero integer
 * - no account balance is negative at any point in time
 * - every transfer has exactly two sides that cancel out
 */
export function reconcile(state) {
  const problems = [];
  const accountIds = new Set(state.customers.flatMap((c) => c.accounts.map((a) => a.id)));
  for (const t of state.transactions) {
    if (!Number.isInteger(t.amountCents) || t.amountCents === 0) problems.push(`Transaction ${t.id} has an invalid amount.`);
    if (!accountIds.has(t.accountId)) problems.push(`Transaction ${t.id} refers to an unknown account.`);
  }
  for (const id of accountIds) {
    let running = 0;
    const rows = state.transactions.filter((t) => t.accountId === id).slice().sort(compareChronological);
    for (const t of rows) {
      running += t.amountCents;
      if (running < 0) {
        problems.push(`Account ${id} went below zero on ${t.date}.`);
        break;
      }
    }
  }
  const groups = new Map();
  for (const t of state.transactions.filter((t) => t.type === 'transfer')) {
    if (!groups.has(t.transferId)) groups.set(t.transferId, []);
    groups.get(t.transferId).push(t);
  }
  for (const [transferId, sides] of groups) {
    if (sides.length !== 2 || sides[0].amountCents + sides[1].amountCents !== 0) {
      problems.push(`Transfer ${transferId} does not have two matching sides.`);
    }
  }
  return { ok: problems.length === 0, problems };
}

/** Transactions for a set of accounts, newest first, with optional filters. */
export function filterTransactions(transactions, { accountIds, search = '', type = 'all', category = 'all', from = '', to = '' }) {
  const ids = new Set(accountIds);
  const needle = search.trim().toLowerCase();
  return transactions
    .filter((t) => ids.has(t.accountId))
    .filter((t) => type === 'all' || t.type === type)
    .filter((t) => category === 'all' || t.category === category)
    .filter((t) => !from || t.date >= from)
    .filter((t) => !to || t.date <= to)
    .filter((t) => {
      if (!needle) return true;
      return t.description.toLowerCase().includes(needle) || t.category.toLowerCase().includes(needle);
    })
    .sort(compareNewestFirst);
}
