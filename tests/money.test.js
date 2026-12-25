import { describe, expect, it } from 'vitest';
import { parseAmountToCents, formatCents, formatSignedCents, centsToDecimalString } from '../src/lib/money.js';

describe('parseAmountToCents', () => {
  it.each([
    ['25', 2500],
    ['25.5', 2550],
    ['25.50', 2550],
    ['0.01', 1],
    ['.75', 75],
    ['$12.34', 1234],
    ['1,250.00', 125000],
    ['  8.10  ', 810],
    ['1000000', 100000000],
  ])('reads %s as %i cents', (input, cents) => {
    expect(parseAmountToCents(input)).toEqual({ ok: true, cents });
  });

  it('accepts a trailing decimal point as whole dollars', () => {
    expect(parseAmountToCents('12.')).toEqual({ ok: true, cents: 1200 });
  });

  it('avoids floating point errors such as 0.1 + 0.2', () => {
    const a = parseAmountToCents('0.10');
    const b = parseAmountToCents('0.20');
    expect(a.cents + b.cents).toBe(30);
    expect(parseAmountToCents('19.99').cents).toBe(1999);
  });

  it.each([
    ['', 'Enter an amount.'],
    ['   ', 'Enter an amount.'],
    ['0', 'greater than zero'],
    ['0.00', 'greater than zero'],
    ['-5', 'positive amount'],
    ['1.234', 'two decimal places'],
    ['abc', 'valid amount'],
    ['1,25', 'thousands'],
    ['1e3', 'valid amount'],
    ['1000000.01', '$1,000,000.00 or less'],
  ])('rejects %j', (input, message) => {
    const result = parseAmountToCents(input);
    expect(result.ok).toBe(false);
    expect(result.error).toContain(message);
  });
});

describe('formatting', () => {
  it('formats cents as dollars', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(5)).toBe('$0.05');
    expect(formatCents(123456)).toBe('$1,234.56');
    expect(formatCents(-500)).toBe('-$5.00');
  });

  it('formats signed amounts for lists', () => {
    expect(formatSignedCents(2500)).toBe('+$25.00');
    expect(formatSignedCents(-2500)).toBe('-$25.00');
  });

  it('writes plain decimals for CSV', () => {
    expect(centsToDecimalString(1234)).toBe('12.34');
    expect(centsToDecimalString(-5)).toBe('-0.05');
    expect(centsToDecimalString(100000)).toBe('1000.00');
  });

  it('refuses non-integer cents', () => {
    expect(() => formatCents(10.5)).toThrow();
  });
});
