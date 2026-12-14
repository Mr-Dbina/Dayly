import type { DayTotal } from './api';
import { addDays, isoDate, monthName, weekday } from './format.ts';

export type Period = 'day' | 'week' | 'month' | 'year';
type Bar = { label: string; cents: number; now: boolean };

/** What was spent and saved in the period around `today`, and the spending split into bars. Weeks start on Sunday. */
export function totalsFor(rows: DayTotal[], period: Period, today: string) {
  const sum = (from: string, to: string, count: (r: DayTotal) => number) =>
    rows.reduce((cents, r) => (r.day >= from && r.day <= to ? cents + count(r) : cents), 0);

  const parts = split(period, today);
  const from = parts[0].from;
  const to = parts[parts.length - 1].to;
  const bought = sum(from, to, (r) => r.bought);
  const paid = sum(from, to, (r) => r.paid);

  const bars: Bar[] = [];
  for (const part of period === 'day' ? [] : parts) {
    const cents = sum(part.from, part.to, (r) => r.bought + r.paid);
    if (part.from > today && cents === 0) continue; // still to come
    if (period === 'year' && part.to < today && cents === 0 && bars.length === 0) continue; // before the app was used
    bars.push({ label: part.label, cents, now: part.from <= today && today <= part.to });
  }
  return { bought, paid, spent: bought + paid, saved: sum(from, to, (r) => r.saved), bars };
}

/** The days of the week, the weeks of the month or the months of the year. */
function split(period: Period, today: string): { label: string; from: string; to: string }[] {
  if (period === 'day') return [{ label: 'Today', from: today, to: today }];
  if (period === 'week') {
    const sunday = addDays(today, -weekday(today));
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => ({ label, from: addDays(sunday, i), to: addDays(sunday, i) }));
  }
  const year = today.slice(0, 4);
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const month = `${year}-${String(i + 1).padStart(2, '0')}`;
      return { label: monthName(month).slice(0, 3), from: `${month}-01`, to: lastDay(month) };
    });
  }
  const month = today.slice(0, 7);
  const end = lastDay(month);
  const weeks = [];
  for (let from = `${month}-01`; from <= end;) {
    const saturday = addDays(from, 6 - weekday(from));
    const to = saturday < end ? saturday : end;
    const [first, last] = [from, to].map((d) => Number(d.slice(8)));
    weeks.push({ label: `${monthName(month).slice(0, 3)} ${first === last ? first : `${first}–${last}`}`, from, to });
    from = addDays(to, 1);
  }
  return weeks;
}

function lastDay(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return isoDate(new Date(y, m, 0));
}
