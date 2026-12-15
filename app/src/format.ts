// Money is whole cents everywhere. Dates are 'YYYY-MM-DD' and months 'YYYY-MM', in the user's own timezone.

/** "1,234.5" to 123450. Returns null when the text is not a valid amount. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[\s,₱]/g, '');
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(clean)) return null;
  const [whole, part = ''] = clean.split('.');
  const cents = Number(whole || 0) * 100 + Number(part.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** What is typed into a money box, with thousands separators: "35000" to "35,000". Returns null when it cannot become an amount. */
export function groupDigits(text: string): string | null {
  const clean = text.replace(/[\s,₱]/g, '');
  if (!/^\d*\.?\d{0,2}$/.test(clean)) return null;
  const [whole, part] = clean.split('.');
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, ',');
  return part === undefined ? grouped : `${grouped}.${part}`;
}

/** Where the caret goes in grouped text so that `after` digits stay to its right. */
export function caretBefore(text: string, after: number): number {
  let at = text.length;
  while (at > 0 && (after > 0 || text[at - 1] === ',')) if (text[--at] !== ',') after--;
  return at;
}

/** 3500000 to "₱35,000", 194444 to "₱1,944.44" */
export function formatPeso(cents: number): string {
  return pesos(cents, { minimumFractionDigits: cents % 100 ? 2 : 0 });
}

/** Whole pesos for calendar cells: 194444 to "₱1,944". From `shortFrom` pesos up, "₱35.3K". */
export function formatPesoCell(cents: number, shortFrom: number): string {
  const whole = Math.round(cents / 100) * 100;
  return whole >= shortFrom * 100
    ? pesos(whole, { notation: 'compact', maximumSignificantDigits: 3 })
    : formatPeso(whole);
}

function pesos(cents: number, options: Intl.NumberFormatOptions): string {
  // `|| 0` turns -0 into 0, which would print as "-₱0".
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', ...options }).format(cents / 100 || 0);
}

/** 427000 to "4,270", for text boxes */
export function plain(cents: number): string {
  const part = cents % 100;
  const whole = String((cents - part) / 100).replace(/\B(?=(\d{3})+$)/g, ',');
  return part ? `${whole}.${String(part).padStart(2, '0')}` : whole;
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return isoDate(new Date(y, m - 1 + n, 1)).slice(0, 7);
}

/** "2026-12-01" and -1 to "2026-11-30" */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthName(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** 0 is Sunday */
export function weekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function dayName(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${DAYS[weekday(date)]}, ${d} ${MONTHS[m - 1]}`;
}

/** Days from today until a due day of that month; below 0 is late. Day 31 means the last day in shorter months. */
export function dueIn(dueDay: number, month: string, today: string): number {
  return (Date.parse(`${month}-${String(dueDate(dueDay, month)).padStart(2, '0')}`) - Date.parse(today)) / 86_400_000;
}

export function dueText(days: number, dueDay: number, month: string): string {
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days === -1) return 'Late by 1 day';
  if (days < 0) return `Late by ${-days} days`;
  if (days <= 7) return `Due in ${days} days`;
  return `Due on ${dueDate(dueDay, month)} ${MONTHS[Number(month.slice(5)) - 1]}`;
}

/** What a due-day box may hold: "" or a day from 1 to 31. Null rejects the keystroke. */
export function dayText(typed: string): string | null {
  const text = typed.replace(/\s/g, '');
  return /^([1-9]|[12]\d|3[01])?$/.test(text) ? text : null;
}

/** 1 to "1st", 12 to "12th", 22 to "22nd" */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${(!teen && ['th', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
}

/** The date a due day falls on in that month. */
export function dueDate(dueDay: number, month: string): number {
  const [y, m] = month.split('-').map(Number);
  return Math.min(dueDay, new Date(y, m, 0).getDate());
}
