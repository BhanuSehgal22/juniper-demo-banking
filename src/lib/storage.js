// Saves the demo in the visitor's own browser with localStorage.
// Nothing is sent anywhere. If saved data is missing, damaged or from an older
// version, the demo starts again from fresh sample data.

import { createSampleState } from './sampleData.js';
import { reconcile } from './ledger.js';

export const STORAGE_KEY = 'juniper-demo-banking:v1';

function looksValid(data) {
  return (
    data &&
    data.version === 1 &&
    Array.isArray(data.customers) &&
    Array.isArray(data.transactions) &&
    data.customers.every((c) => typeof c.id === 'string' && Array.isArray(c.accounts)) &&
    data.transactions.every(
      (t) => typeof t.id === 'string' && typeof t.accountId === 'string' && Number.isInteger(t.amountCents) && typeof t.date === 'string',
    )
  );
}

export function loadState(storage = globalThis.localStorage, now = new Date()) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (looksValid(data) && reconcile(data).ok) {
        if (!data.customers.some((c) => c.id === data.selectedCustomerId)) {
          data.selectedCustomerId = data.customers[0].id;
        }
        return { state: data, notice: null };
      }
      return { state: createSampleState(now), notice: 'Saved demo data could not be read, so the sample data was restored.' };
    }
  } catch {
    return { state: createSampleState(now), notice: 'This browser did not allow saved data to be read, so changes will last only until the page is closed.' };
  }
  return { state: createSampleState(now), notice: null };
}

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
