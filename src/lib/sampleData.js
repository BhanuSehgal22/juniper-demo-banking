// Made-up sample customers and transactions. Dates are counted back from
// "today", so the sample history always looks recent, whenever the demo is opened.
// All names, account numbers and amounts are fictional.

import { addDays, addMonths, monthKey, todayISO } from './dates.js';

export const SAMPLE_CUSTOMERS = [
  {
    id: 'c-rowan',
    name: 'Rowan Ellis',
    accounts: [
      { id: 'a-rowan-checking', name: 'Everyday Checking', type: 'checking', last4: '4821' },
      { id: 'a-rowan-savings', name: 'Rainy Day Savings', type: 'savings', last4: '7390' },
    ],
  },
  {
    id: 'c-priya',
    name: 'Priya Natarajan',
    accounts: [
      { id: 'a-priya-checking', name: 'Everyday Checking', type: 'checking', last4: '1156' },
      { id: 'a-priya-savings', name: 'Travel Savings', type: 'savings', last4: '6042' },
    ],
  },
  {
    id: 'c-marcus',
    name: 'Marcus Bell',
    accounts: [
      { id: 'a-marcus-checking', name: 'Everyday Checking', type: 'checking', last4: '3307' },
      { id: 'a-marcus-savings', name: 'Home Fund Savings', type: 'savings', last4: '9915' },
    ],
  },
];

// Each pattern is [day of month, account, description, category, amount in cents].
// "c" is checking, "s" is savings. Negative amounts are money out.
const PATTERNS = {
  'c-rowan': [
    [1, 'c', 'Rent – Juniper Court Apartments', 'Housing', -145000],
    [2, 'c', 'Paycheck – Harbor Light Books', 'Income', 231540],
    [3, 's', 'Monthly savings transfer', 'Transfer', 30000, 'transfer-in'],
    [3, 'c', 'Monthly savings transfer', 'Transfer', -30000, 'transfer-out'],
    [4, 'c', 'Electric bill – Tidewater Power', 'Utilities', -8642],
    [5, 'c', 'Groceries – Green Basket Market', 'Groceries', -11237],
    [6, 'c', 'Bus pass', 'Transport', -7000],
    [8, 'c', 'Phone plan', 'Utilities', -4500],
    [9, 'c', 'Dinner – Salt & Vine', 'Dining', -5830],
    [11, 'c', 'Groceries – Green Basket Market', 'Groceries', -9644],
    [13, 'c', 'Streaming subscription', 'Entertainment', -1599],
    [15, 'c', 'Pharmacy', 'Health', -2340],
    [16, 'c', 'Paycheck – Harbor Light Books', 'Income', 231540],
    [18, 'c', 'Groceries – Corner Pantry', 'Groceries', -7315],
    [19, 's', 'Savings interest', 'Income', 412],
    [21, 'c', 'Coffee and lunch', 'Dining', -2215],
    [23, 'c', 'Bookstore', 'Shopping', -3478],
    [25, 'c', 'Groceries – Green Basket Market', 'Groceries', -10502],
    [27, 'c', 'Gas station', 'Transport', -4180],
  ],
  'c-priya': [
    [1, 'c', 'Mortgage payment', 'Housing', -182075],
    [3, 'c', 'Paycheck – Lantern Design Studio', 'Income', 312000],
    [4, 'c', 'Internet service', 'Utilities', -7999],
    [5, 's', 'Travel fund transfer', 'Transfer', 50000, 'transfer-in'],
    [5, 'c', 'Travel fund transfer', 'Transfer', -50000, 'transfer-out'],
    [7, 'c', 'Groceries – Fresh Fields', 'Groceries', -14320],
    [9, 'c', 'Rideshare', 'Transport', -2765],
    [10, 'c', 'Water bill', 'Utilities', -5210],
    [12, 'c', 'Concert tickets', 'Entertainment', -9800],
    [14, 'c', 'Groceries – Fresh Fields', 'Groceries', -12875],
    [15, 'c', 'Dentist visit', 'Health', -6500],
    [17, 'c', 'Paycheck – Lantern Design Studio', 'Income', 312000],
    [20, 'c', 'Lunch with team', 'Dining', -4120],
    [22, 's', 'Savings interest', 'Income', 905],
    [24, 'c', 'Clothing store', 'Shopping', -8790],
    [26, 'c', 'Groceries – Fresh Fields', 'Groceries', -11040],
    [28, 'c', 'Fuel', 'Transport', -5230],
  ],
  'c-marcus': [
    [1, 'c', 'Rent – Old Mill Lofts', 'Housing', -120000],
    [2, 'c', 'Paycheck – Bayside Logistics', 'Income', 198725],
    [4, 'c', 'Groceries – Value Foods', 'Groceries', -8890],
    [6, 'c', 'Electric bill', 'Utilities', -7125],
    [7, 's', 'Home fund transfer', 'Transfer', 40000, 'transfer-in'],
    [7, 'c', 'Home fund transfer', 'Transfer', -40000, 'transfer-out'],
    [9, 'c', 'Car insurance', 'Transport', -11240],
    [11, 'c', 'Takeout – Noodle House', 'Dining', -3145],
    [13, 'c', 'Gym membership', 'Health', -3500],
    [14, 'c', 'Groceries – Value Foods', 'Groceries', -9675],
    [16, 'c', 'Paycheck – Bayside Logistics', 'Income', 198725],
    [18, 'c', 'Movie night', 'Entertainment', -2850],
    [20, 's', 'Savings interest', 'Income', 633],
    [22, 'c', 'Hardware store', 'Shopping', -6412],
    [24, 'c', 'Phone plan', 'Utilities', -5500],
    [26, 'c', 'Groceries – Value Foods', 'Groceries', -7930],
    [28, 'c', 'Fuel', 'Transport', -4870],
  ],
};

const OPENING = {
  'c-rowan': { c: 185000, s: 620000 },
  'c-priya': { c: 240000, s: 1250000 },
  'c-marcus': { c: 210000, s: 410000 },
};

// Spending amounts change a little from month to month so the charts are not flat.
// Paychecks and interest stay the same. The change is deterministic.
const MONTH_FACTORS = [0.94, 1.08, 0.97, 1.12, 0.9, 1.05, 1.0];
function varyByMonth(amount, category, offset) {
  if (amount > 0 || category === 'Housing') return amount;
  return -Math.round(-amount * MONTH_FACTORS[offset + 6]);
}

/** Build a fresh demo state with dates relative to `now`. */
export function createSampleState(now = new Date()) {
  const today = todayISO(now);
  const currentMonth = monthKey(today);
  const customers = SAMPLE_CUSTOMERS.map((c) => ({ ...c, accounts: c.accounts.map((a) => ({ ...a })) }));
  const transactions = [];
  let seq = 0;
  let transferCount = 0;

  const push = (entry) => {
    seq += 1;
    transactions.push({ id: `s-${seq}`, seq, ...entry });
  };

  for (const customer of customers) {
    const checking = customer.accounts.find((a) => a.type === 'checking');
    const savings = customer.accounts.find((a) => a.type === 'savings');
    const accountFor = (key) => (key === 'c' ? checking.id : savings.id);

    // Opening balances six months ago, on the first day of that month.
    const openingMonth = addMonths(currentMonth, -6);
    const openingDate = `${openingMonth}-01`;
    push({ accountId: checking.id, date: openingDate, description: 'Opening balance', category: 'Other', amountCents: OPENING[customer.id].c, type: 'deposit' });
    push({ accountId: savings.id, date: openingDate, description: 'Opening balance', category: 'Other', amountCents: OPENING[customer.id].s, type: 'deposit' });

    for (let offset = -6; offset <= 0; offset += 1) {
      const month = addMonths(currentMonth, offset);
      const pendingTransfer = {};
      for (const [day, acct, description, category, amount, transferSide] of PATTERNS[customer.id]) {
        const date = `${month}-${String(day).padStart(2, '0')}`;
        if (date > today) continue; // never create future transactions
        if (transferSide) {
          // Pair the two sides of each monthly transfer.
          const key = `${month}-${day}`;
          if (!pendingTransfer[key]) {
            transferCount += 1;
            pendingTransfer[key] = `sx-${transferCount}`;
          }
          const other = acct === 'c' ? savings : checking;
          push({
            accountId: accountFor(acct),
            date,
            description: `${description} (${acct === 'c' ? 'to' : 'from'} ${acct === 'c' ? savings.name : checking.name})`,
            category,
            amountCents: amount,
            type: 'transfer',
            transferId: pendingTransfer[key],
            counterpartyAccountId: other.id,
          });
          continue;
        }
        push({
          accountId: accountFor(acct),
          date,
          description,
          category,
          amountCents: varyByMonth(amount, category, offset),
          type: amount > 0 ? 'deposit' : 'withdrawal',
        });
      }
    }

    // A small recent purchase yesterday keeps the history feeling current.
    const yesterday = addDays(today, -1);
    if (yesterday >= openingDate) {
      push({ accountId: checking.id, date: yesterday, description: 'Coffee shop', category: 'Dining', amountCents: -575, type: 'withdrawal' });
    }
  }

  return {
    version: 1,
    customers,
    transactions,
    selectedCustomerId: customers[0].id,
    createdOn: today,
  };
}
