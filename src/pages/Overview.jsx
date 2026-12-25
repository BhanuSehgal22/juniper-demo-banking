import { accountLabel, compareNewestFirst } from '../lib/ledger.js';
import { formatCents } from '../lib/money.js';
import TransactionTable from '../components/TransactionTable.jsx';

export default function Overview({ data, customer, balances }) {
  const ids = customer.accounts.map((a) => a.id);
  const total = ids.reduce((sum, id) => sum + balances[id], 0);
  const recent = data.transactions.filter((t) => ids.includes(t.accountId)).sort(compareNewestFirst).slice(0, 6);
  const names = Object.fromEntries(customer.accounts.map((a) => [a.id, accountLabel(a)]));

  return (
    <>
      <h1>Overview</h1>
      <p className="lede">
        Accounts for sample customer <strong>{customer.name}</strong>. Balances are calculated by adding up every transaction.
      </p>

      <section aria-labelledby="accounts-heading">
        <h2 id="accounts-heading" className="visually-hidden">Accounts</h2>
        <div className="card-grid">
          {customer.accounts.map((a) => (
            <article key={a.id} className={`account-card account-${a.type}`}>
              <p className="account-type">{a.type === 'checking' ? 'Checking' : 'Savings'}</p>
              <h3>{a.name}</h3>
              <p className="account-number">Account ending in {a.last4}</p>
              <p className="account-balance">
                <span className="visually-hidden">Balance </span>
                {formatCents(balances[a.id])}
              </p>
            </article>
          ))}
          <article className="account-card account-total">
            <p className="account-type">Total</p>
            <h3>All accounts</h3>
            <p className="account-number">{customer.accounts.length} accounts</p>
            <p className="account-balance">{formatCents(total)}</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="panel">
        <div className="panel-head">
          <h2 id="recent-heading">Recent activity</h2>
          <a href="#/activity">See all activity</a>
        </div>
        <TransactionTable rows={recent} accountName={(id) => names[id] ?? id} caption="Recent transactions" />
      </section>

      <section className="panel quick-links" aria-labelledby="quick-heading">
        <h2 id="quick-heading">Try it out</h2>
        <ul>
          <li><a href="#/move">Deposit, withdraw or transfer</a> made-up money between these accounts.</li>
          <li><a href="#/activity">Search and filter</a> the transaction history, or download it as a CSV file.</li>
          <li><a href="#/insights">See monthly money in and out</a> and spending by category.</li>
        </ul>
      </section>
    </>
  );
}
