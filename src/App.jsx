import { useEffect, useMemo, useRef, useState } from 'react';
import { ROUTES, useHashRoute } from './hooks/useHashRoute.js';
import { loadState, saveState } from './lib/storage.js';
import { createSampleState } from './lib/sampleData.js';
import { deposit, withdraw, transfer, balanceOf, accountLabel } from './lib/ledger.js';
import { formatCents } from './lib/money.js';
import Overview from './pages/Overview.jsx';
import MoveMoney from './pages/MoveMoney.jsx';
import Activity from './pages/Activity.jsx';
import Insights from './pages/Insights.jsx';

export default function App() {
  const route = useHashRoute();
  const [{ state, notice: loadNotice }] = useState(() => loadState());
  const [data, setData] = useState(state);
  const [status, setStatus] = useState(loadNotice ? { kind: 'error', text: loadNotice } : null);
  const [storageWarning, setStorageWarning] = useState(false);
  const mainRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (!saveState(data)) setStorageWarning(true);
  }, [data]);

  // Move focus to the main content when the page changes, so keyboard and
  // screen reader users land on the new page instead of staying in the menu.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
    const label = ROUTES.find((r) => r.id === route)?.label ?? 'Overview';
    document.title = `${label} · Juniper Demo Banking (demo, not a real bank)`;
  }, [route]);

  const customer = data.customers.find((c) => c.id === data.selectedCustomerId) ?? data.customers[0];

  const balances = useMemo(() => {
    const map = {};
    for (const c of data.customers) for (const a of c.accounts) map[a.id] = balanceOf(data.transactions, a.id);
    return map;
  }, [data]);

  const actions = {
    deposit(input) {
      const result = deposit(data, input);
      if (result.ok) {
        setData(result.state);
        setStatus({ kind: 'success', text: result.message });
      }
      return result;
    },
    withdraw(input) {
      const result = withdraw(data, input);
      if (result.ok) {
        setData(result.state);
        setStatus({ kind: 'success', text: result.message });
      }
      return result;
    },
    transfer(input) {
      const result = transfer(data, input);
      if (result.ok) {
        setData(result.state);
        setStatus({ kind: 'success', text: result.message });
      }
      return result;
    },
    selectCustomer(id) {
      const next = data.customers.find((c) => c.id === id);
      if (!next) return;
      setData({ ...data, selectedCustomerId: id });
      setStatus({ kind: 'info', text: `Now viewing sample customer ${next.name}.` });
    },
    reset() {
      const fresh = createSampleState();
      setData(fresh);
      setStatus({ kind: 'info', text: 'Demo data was reset to the original sample customers and transactions.' });
    },
  };

  const pageProps = { data, customer, balances, actions, setStatus };

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>
        Skip to main content
      </a>

      <div className="demo-banner" role="note">
        <strong>Demo only.</strong> Juniper Demo Banking is a portfolio project. All money, people and account numbers are made up. It is not a real bank and cannot move real money.
      </div>

      <header className="site-header">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
            <rect width="64" height="64" rx="14" fill="#1f4d3a" />
            <path d="M32 10c-9 8-13 17-13 26 0 8 5 14 13 18 8-4 13-10 13-18 0-9-4-18-13-26z" fill="#e8f3ea" />
            <path d="M32 16v34" stroke="#1f4d3a" strokeWidth="3" strokeLinecap="round" />
            <path d="M32 28l-7-5M32 36l7-5" stroke="#1f4d3a" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div>
            <p className="brand-name">Juniper Demo Banking</p>
            <p className="brand-tag">Sample accounts for exploring a simple ledger</p>
          </div>
        </div>

        <div className="customer-switch">
          <label htmlFor="customer-select">Sample customer</label>
          <select id="customer-select" value={customer.id} onChange={(e) => actions.selectCustomer(e.target.value)}>
            {data.customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </header>

      <nav className="site-nav" aria-label="Main">
        <ul>
          {ROUTES.map((r) => (
            <li key={r.id}>
              <a href={`#/${r.id}`} aria-current={route === r.id ? 'page' : undefined}>{r.label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <main id="main" ref={mainRef} tabIndex={-1} className="site-main">
        <div className={`status ${status ? `status-${status.kind}` : ''}`} role="status" aria-live="polite">
          {status && (
            <>
              <span>{status.text}</span>
              <button type="button" className="status-close" onClick={() => setStatus(null)} aria-label="Dismiss message">×</button>
            </>
          )}
        </div>
        {storageWarning && (
          <p className="status status-error" role="alert">
            This browser is not saving data, so changes will be lost when the page is closed.
          </p>
        )}

        {route === 'overview' && <Overview {...pageProps} />}
        {route === 'move' && <MoveMoney {...pageProps} />}
        {route === 'activity' && <Activity {...pageProps} />}
        {route === 'insights' && <Insights {...pageProps} />}
      </main>

      <footer className="site-footer">
        <p>
          Demo with made-up money. Data stays in this browser only.{' '}
          <ResetButton onReset={actions.reset} />
        </p>
        <p className="muted">
          Viewing {customer.name}: {customer.accounts.map((a) => `${accountLabel(a)} ${formatCents(balances[a.id])}`).join(' · ')}
        </p>
      </footer>
    </>
  );
}

function ResetButton({ onReset }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" className="link-button" onClick={() => setConfirming(true)}>
        Reset demo data
      </button>
    );
  }
  return (
    <span className="confirm-reset" role="group" aria-label="Confirm reset">
      Reset all sample customers to the starting data?{' '}
      <button type="button" className="button button-small" onClick={() => { onReset(); setConfirming(false); }}>
        Yes, reset
      </button>{' '}
      <button type="button" className="button button-small button-secondary" onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </span>
  );
}
