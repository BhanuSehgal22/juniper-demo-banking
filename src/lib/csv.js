// CSV export with protection against spreadsheet formula injection.
// A cell that starts with =, +, -, @, a tab or a carriage return can be run as
// a formula when the file is opened in Excel or Google Sheets. Such cells get a
// leading apostrophe so they are always treated as text.

import { centsToDecimalString } from './money.js';

const DANGEROUS_START = /^[=+\-@\t\r]/;

export function escapeCsvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (DANGEROUS_START.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

/**
 * Build a CSV of transactions. `accountName` maps an account id to a label.
 * Amounts are plain decimals; negative amounts are numbers, not formulas, so
 * they are written without the apostrophe guard.
 */
export function transactionsToCsv(transactions, accountName) {
  const header = ['Date', 'Account', 'Description', 'Category', 'Type', 'Amount', 'Balance after'];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const t of transactions) {
    const row = [
      escapeCsvCell(t.date),
      escapeCsvCell(accountName(t.accountId)),
      escapeCsvCell(t.description),
      escapeCsvCell(t.category),
      escapeCsvCell(t.type),
      centsToDecimalString(t.amountCents),
      t.balanceAfterCents === undefined ? '' : centsToDecimalString(t.balanceAfterCents),
    ];
    lines.push(row.join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
