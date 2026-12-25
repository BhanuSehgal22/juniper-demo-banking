import { describe, expect, it } from 'vitest';
import { escapeCsvCell, transactionsToCsv } from '../src/lib/csv.js';

describe('CSV export', () => {
  it.each(['=SUM(A1:A2)', '+1+1', '-2+3', '@cmd', '\tstart', '\rstart'])('neutralises formula-like text %j', (text) => {
    const cell = escapeCsvCell(text);
    expect(cell.replace(/^"/, '').startsWith("'")).toBe(true);
  });

  it('quotes commas, quotes and line breaks', () => {
    expect(escapeCsvCell('Rent, June')).toBe('"Rent, June"');
    expect(escapeCsvCell('The "Best" Cafe')).toBe('"The ""Best"" Cafe"');
    expect(escapeCsvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('leaves ordinary text alone', () => {
    expect(escapeCsvCell('Groceries')).toBe('Groceries');
  });

  it('writes amounts as plain decimals and guards descriptions', () => {
    const csv = transactionsToCsv(
      [
        { date: '2026-12-24', accountId: 'a', description: '=HYPERLINK("http://example.com")', category: 'Other', type: 'withdrawal', amountCents: -1234, balanceAfterCents: 500 },
      ],
      () => 'Everyday Checking ••4821',
    );
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('Date,Account,Description,Category,Type,Amount,Balance after');
    expect(lines[1]).toContain('"\'=HYPERLINK(""http://example.com"")"');
    expect(lines[1]).toContain(',-12.34,5.00');
  });
});
