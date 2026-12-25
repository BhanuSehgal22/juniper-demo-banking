import { useMemo, useState } from 'react';
import { accountLabel, CATEGORIES, filterTransactions, runningBalances } from '../lib/ledger.js';
import { transactionsToCsv } from '../lib/csv.js';
import { todayISO } from '../lib/dates.js';
import TransactionTable from '../components/TransactionTable.jsx';

const EMPTY = { account: 'all', search: '', type: 'all', category: 'all', from: '', to: '' };

export default function Activity({ data, customer, setStatus }) {
  const [filters, setFilters] = useState(EMPTY);
  const names = useMemo(() => Object.fromEntries(customer.accounts.map((a) => [a.id, accountLabel(a)])), [customer]);
  const customerIds = customer.accounts.map((a) => a.id);

  const rows = useMemo(() => {
    const accountIds = filters.account === 'all' ? customerIds : [filters.account];
    const filtered = filterTransactions(data.transactions, { ...filters, accountIds });
    // "Balance after" only makes sense for one account at a time.
    if (filters.account === 'all') return filtered;
    const running = runningBalances(data.transactions, filters.account);
    return filtered.map((t) => ({ ...t, balanceAfterCents: running.get(t.id) }));
  }, [data.transactions, filters, customer]);

  const update = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const active = Object.keys(EMPTY).some((k) => filters[k] !== EMPTY[k]);

  function exportCsv() {
    const csv = transactionsToCsv(rows, (id) => names[id] ?? id);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const who = customer.name.toLowerCase().replace(/[^a-z]+/g, '-');
    link.href = url;
    link.download = `juniper-demo-${who}-transactions-${todayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus({ kind: 'success', text: `Downloaded ${rows.length} transaction${rows.length === 1 ? '' : 's'} as a CSV file.` });
  }

  return (
    <>
      <h1>Activity</h1>
      <p className="lede">Transaction history for <strong>{customer.name}</strong>. Search, filter, and download what you see.</p>

      <form className="panel filters" role="search" aria-label="Filter transactions" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="f-search">Search</label>
          <input id="f-search" type="search" placeholder="Description or category" value={filters.search} onChange={update('search')} />
        </div>
        <div className="field">
          <label htmlFor="f-account">Account</label>
          <select id="f-account" value={filters.account} onChange={update('account')}>
            <option value="all">All accounts</option>
            {customer.accounts.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-type">Type</label>
          <select id="f-type" value={filters.type} onChange={update('type')}>
            <option value="all">All types</option>
            <option value="deposit">Deposits</option>
            <option value="withdrawal">Withdrawals</option>
            <option value="transfer">Transfers</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-category">Category</label>
          <select id="f-category" value={filters.category} onChange={update('category')}>
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-from">From date</label>
          <input id="f-from" type="date" value={filters.from} onChange={update('from')} />
        </div>
        <div className="field">
          <label htmlFor="f-to">To date</label>
          <input id="f-to" type="date" value={filters.to} onChange={update('to')} />
        </div>
        <div className="filter-actions">
          <button type="button" className="button button-secondary" onClick={() => setFilters(EMPTY)} disabled={!active}>Clear filters</button>
          <button type="button" className="button" onClick={exportCsv} disabled={rows.length === 0}>Download CSV</button>
        </div>
      </form>

      <p className="result-count" aria-live="polite">
        {rows.length} transaction{rows.length === 1 ? '' : 's'} shown
        {filters.account === 'all' && rows.length > 0 ? '. Choose one account to see the balance after each transaction.' : '.'}
      </p>

      <TransactionTable
        rows={rows}
        accountName={(id) => names[id] ?? id}
        showBalance={filters.account !== 'all'}
        caption="Transaction history"
      />
    </>
  );
}
