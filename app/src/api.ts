// The Android emulator and real phones cannot use "localhost"; set EXPO_PUBLIC_API_URL for those.
const BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000') + '/api/v1';

export type Category = 'bill' | 'expense' | 'debt' | 'savings';

export type Item = { id: number; category: Category; name: string; budget_cents: number; actual_cents: number | null; due_day: number | null; done_on: string | null };

export type Spending = { id: number; spent_on: string; name: string; amount_cents: number };

/** One day: things bought, bills and expenses paid, and savings put away. */
export type DayTotal = { day: string; bought: number; paid: number; saved: number };

export type Month = {
  income_cents: number;
  cushion_cents: number;
  items: Item[];
  spending: Spending[];
  /** This month is still empty and last month has a plan to copy. */
  can_copy: boolean;
  summary: {
    days_in_month: number;
    days_left: number;
    amount_left: number;
    spent: number;
    remaining: number;
    plan_per_day: number;
    per_day: number;
    left_today: number;
  };
};

/** The server wants a password, or the saved one is wrong. */
export class LockedError extends Error {}

// Browsers remember the password. Phone builds have no localStorage, so they ask at each launch.
const KEY = 'daily-password';
let password = globalThis.localStorage?.getItem(KEY) ?? '';

export function setPassword(value: string) {
  password = value;
  if (value) globalThis.localStorage?.setItem(KEY, value);
  else globalThis.localStorage?.removeItem(KEY);
}

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(password && { Authorization: `Bearer ${password}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the API is running, then try again.');
  }
  if (response.status === 401) {
    setPassword('');
    throw new LockedError('Wrong password.');
  }
  const reply = await response.json().catch(() => null);
  if (!reply?.success) throw new Error(reply?.error?.message ?? 'Something went wrong. Please try again.');
  return reply.data;
}

export const api = {
  month: (month: string, today: string) => request<Month>('GET', `/months/${month}?today=${today}`),
  totals: (today: string) => request<DayTotal[]>('GET', `/totals?today=${today}`),
  saveMonth: (month: string, body: { income_cents: number; cushion_cents: number }) => request('PUT', `/months/${month}`, body),
  copyLastMonth: (month: string) => request('POST', `/months/${month}/copy`),
  addItem: (month: string, body: { category: Category; name: string; budget_cents: number; due_day: number | null }) => request('POST', `/months/${month}/items`, body),
  saveItem: ({ id, ...body }: Item) => request('PUT', `/items/${id}`, body),
  deleteItem: (id: number) => request('DELETE', `/items/${id}`),
  addSpending: (body: { spent_on: string; name: string; amount_cents: number }) => request('POST', '/spending', body),
  deleteSpending: (id: number) => request('DELETE', `/spending/${id}`),
};
