import { useId, useState } from 'react';
import { accountLabel, CATEGORIES } from '../lib/ledger.js';
import { formatCents, parseAmountToCents } from '../lib/money.js';
import { todayISO } from '../lib/dates.js';

const TABS = [
  { id: 'deposit', label: 'Deposit' },
  { id: 'withdraw', label: 'Withdraw' },
  { id: 'transfer', label: 'Transfer' },
];

const SPEND_CATEGORIES = CATEGORIES.filter((c) => c !== 'Income' && c !== 'Transfer');
const DEPOSIT_CATEGORIES = ['Income', 'Other'];

export default function MoveMoney({ customer, balances, actions }) {
  const [tab, setTab] = useState('deposit');

  function onTabKey(e, index) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = e.key === 'ArrowRight' ? (index + 1) % TABS.length : (index - 1 + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  }

  return (
    <>
      <h1>Move money</h1>
      <p className="lede">
        Deposit, withdraw or transfer made-up money for <strong>{customer.name}</strong>. Withdrawals and transfers that would overdraw an account are blocked.
      </p>

      <div className="tabs" role="tablist" aria-label="Type of transaction">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls="move-panel"
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="move-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="panel">
        {tab === 'transfer' ? (
          <TransferForm key={customer.id} customer={customer} balances={balances} actions={actions} />
        ) : (
          <SingleAccountForm key={`${customer.id}-${tab}`} mode={tab} customer={customer} balances={balances} actions={actions} />
        )}
      </div>
    </>
  );
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined,
      })}
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="error-text">{error}</p>}
    </div>
  );
}

function SingleAccountForm({ mode, customer, balances, actions }) {
  const uid = useId();
  const isDeposit = mode === 'deposit';
  const [accountId, setAccountId] = useState(customer.accounts[0].id);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(isDeposit ? 'Income' : 'Other');
  const [date, setDate] = useState(todayISO());
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  function submit(e) {
    e.preventDefault();
    const parsed = parseAmountToCents(amount);
    const nextErrors = {};
    if (!parsed.ok) nextErrors.amount = parsed.error;
    if (!date) nextErrors.date = 'Choose a date.';
    else if (date > todayISO()) nextErrors.date = 'The date cannot be in the future.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) {
      document.getElementById(`${uid}-amount`)?.focus();
      return;
    }
    const result = actions[mode]({ accountId, amountCents: parsed.cents, description, category, date });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setAmount('');
    setDescription('');
  }

  const categories = isDeposit ? DEPOSIT_CATEGORIES : SPEND_CATEGORIES;

  return (
    <form onSubmit={submit} noValidate>
      <h2>{isDeposit ? 'Make a deposit' : 'Make a withdrawal'}</h2>
      <Field id={`${uid}-account`} label={isDeposit ? 'Deposit to' : 'Withdraw from'}>
        {(props) => (
          <select {...props} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {customer.accounts.map((a) => (
              <option key={a.id} value={a.id}>{accountLabel(a)} — {formatCents(balances[a.id])}</option>
            ))}
          </select>
        )}
      </Field>
      <Field id={`${uid}-amount`} label="Amount" error={errors.amount} hint="Dollars and cents, for example 25.50.">
        {(props) => (
          <input {...props} type="text" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} />
        )}
      </Field>
      <Field id={`${uid}-desc`} label="Description (optional)">
        {(props) => (
          <input {...props} type="text" maxLength={80} value={description} onChange={(e) => setDescription(e.target.value)} />
        )}
      </Field>
      <Field id={`${uid}-cat`} label="Category">
        {(props) => (
          <select {...props} value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
      </Field>
      <Field id={`${uid}-date`} label="Date" error={errors.date}>
        {(props) => (
          <input {...props} type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
        )}
      </Field>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" className="button">{isDeposit ? 'Deposit' : 'Withdraw'}</button>
    </form>
  );
}

function TransferForm({ customer, balances, actions }) {
  const uid = useId();
  const [fromId, setFromId] = useState(customer.accounts[0].id);
  const [toId, setToId] = useState(customer.accounts[1]?.id ?? customer.accounts[0].id);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayISO());
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  function submit(e) {
    e.preventDefault();
    const parsed = parseAmountToCents(amount);
    const nextErrors = {};
    if (!parsed.ok) nextErrors.amount = parsed.error;
    if (fromId === toId) nextErrors.to = 'Choose two different accounts.';
    if (!date) nextErrors.date = 'Choose a date.';
    else if (date > todayISO()) nextErrors.date = 'The date cannot be in the future.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;
    const result = actions.transfer({ fromAccountId: fromId, toAccountId: toId, amountCents: parsed.cents, note, date });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setAmount('');
    setNote('');
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2>Transfer between accounts</h2>
      <p className="hint">A transfer takes money out of one account and puts the same amount into the other, in one step.</p>
      <Field id={`${uid}-from`} label="From">
        {(props) => (
          <select {...props} value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {customer.accounts.map((a) => (
              <option key={a.id} value={a.id}>{accountLabel(a)} — {formatCents(balances[a.id])}</option>
            ))}
          </select>
        )}
      </Field>
      <Field id={`${uid}-to`} label="To" error={errors.to}>
        {(props) => (
          <select {...props} value={toId} onChange={(e) => setToId(e.target.value)}>
            {customer.accounts.map((a) => (
              <option key={a.id} value={a.id}>{accountLabel(a)} — {formatCents(balances[a.id])}</option>
            ))}
          </select>
        )}
      </Field>
      <Field id={`${uid}-amount`} label="Amount" error={errors.amount} hint="Dollars and cents, for example 100.00.">
        {(props) => (
          <input {...props} type="text" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} />
        )}
      </Field>
      <Field id={`${uid}-note`} label="Note (optional)">
        {(props) => <input {...props} type="text" maxLength={60} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <Field id={`${uid}-date`} label="Date" error={errors.date}>
        {(props) => <input {...props} type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />}
      </Field>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button type="submit" className="button">Transfer</button>
    </form>
  );
}
