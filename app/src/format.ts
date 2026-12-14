// Money is whole cents everywhere. Dates are 'YYYY-MM-DD' and months 'YYYY-MM', in the user's own timezone.

/** "1,234.5" to 123450. Returns null when the text is not a valid amount. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[\s,$]/g, '');
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(clean)) return null;
  const [whole, part = ''] = clean.split('.');
  const cents = Number(whole || 0) * 100 + Number(part.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 427000 to "$4,270", 14233 to "$142.33" */
export function money(cents: number): string {
  return (cents < 0 ? '−$' : '$') + plain(Math.abs(cents));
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
