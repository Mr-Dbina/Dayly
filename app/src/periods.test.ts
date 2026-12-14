import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totalsFor } from './periods.ts';

const row = (day: string, bought: number, paid = 0, saved = 0) => ({ day, bought, paid, saved });

test('the four periods count the right days', () => {
  const rows = [row('2026-01-01', 1), row('2026-12-01', 10), row('2026-12-12', 100), row('2026-12-13', 1_000, 5, 7), row('2026-12-14', 10_000, 0, 9), row('2026-12-31', 100_000)];
  const spentAndSaved = (['day', 'week', 'month', 'year'] as const).map((p) => {
    const t = totalsFor(rows, p, '2026-12-14'); // a Monday
    return [t.spent, t.saved];
  });
  assert.deepEqual(spentAndSaved, [[10_000, 9], [11_005, 16], [111_115, 16], [111_116, 16]]);
  const week = totalsFor(rows, 'week', '2026-12-14');
  assert.deepEqual([week.bought, week.paid], [11_000, 5]);
});

test('a week can cross New Year, a month and a year cannot', () => {
  const rows = [row('2026-12-27', 1), row('2026-12-31', 10), row('2027-01-02', 100), row('2027-01-03', 1_000)];
  assert.equal(totalsFor(rows, 'week', '2026-12-30').spent, 111);
  assert.equal(totalsFor(rows, 'week', '2027-01-01').spent, 111);
  assert.equal(totalsFor(rows, 'month', '2027-01-01').spent, 1_100);
  assert.equal(totalsFor(rows, 'year', '2026-12-30').spent, 11);
});

test('bars add up to the total and leave out empty days to come and months before the first spending', () => {
  const rows = [row('2026-12-13', 5), row('2026-12-18', 7)];
  const week = totalsFor(rows, 'week', '2026-12-14').bars;
  assert.deepEqual(week.map((b) => [b.label, b.cents, b.now]), [['Sun', 5, false], ['Mon', 0, true], ['Fri', 7, false]]);
  assert.deepEqual(totalsFor(rows, 'month', '2026-12-31').bars.map((b) => b.label), ['Dec 1–5', 'Dec 6–12', 'Dec 13–19', 'Dec 20–26', 'Dec 27–31']);
  assert.equal(totalsFor([], 'month', '2026-02-28').bars.length, 4); // 1 February 2026 is a Sunday
  assert.deepEqual(totalsFor(rows, 'year', '2026-02-10').bars.map((b) => b.label), ['Feb', 'Dec']);
  assert.deepEqual(totalsFor(rows, 'day', '2026-12-14').bars, []);
});
