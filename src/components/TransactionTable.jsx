import { formatDate } from '../lib/dates.js';
import { formatSignedCents, formatCents } from '../lib/money.js';

const TYPE_LABELS = { deposit: 'Deposit', withdrawal: 'Withdrawal', transfer: 'Transfer' };

export default function TransactionTable({ rows, accountName, showBalance = false, caption }) {
  if (rows.length === 0) {
    return <p className="empty">No transactions match these filters.</p>;
  }
  return (
    <div className="table-wrap">
      <table className="transactions">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Account</th>
            <th scope="col">Category</th>
            <th scope="col">Type</th>
            <th scope="col" className="num">Amount</th>
            {showBalance && <th scope="col" className="num">Balance after</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td data-label="Date">{formatDate(t.date)}</td>
              <td data-label="Description" className="desc">{t.description}</td>
              <td data-label="Account">{accountName(t.accountId)}</td>
              <td data-label="Category"><span className="chip">{t.category}</span></td>
              <td data-label="Type">{TYPE_LABELS[t.type] ?? t.type}</td>
              <td data-label="Amount" className={`num ${t.amountCents > 0 ? 'money-in' : 'money-out'}`}>
                {formatSignedCents(t.amountCents)}
              </td>
              {showBalance && (
                <td data-label="Balance after" className="num">
                  {t.balanceAfterCents === undefined ? '—' : formatCents(t.balanceAfterCents)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
