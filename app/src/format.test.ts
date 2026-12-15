import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, addMonths, caretBefore, dayText, dueDate, dueIn, dueText, formatPeso, formatPesoCell, groupDigits, ordinal, parseMoney, plain, weekday } from './format.ts';

test('parseMoney reads what people type', () => {
  for (const [text, cents] of [['32,000', 3200000], ['₱1,234.5', 123450], ['0.29', 29], ['.5', 50], ['12.', 1200], ['0', 0]] as const)
    assert.equal(parseMoney(text), cents, text);
  for (const text of ['', '.', 'abc', '-5', '1.234', '1e5', '1.2.3']) assert.equal(parseMoney(text), null, text);
});

test('dayText keeps only days 1 to 31', () => {
  for (const [typed, text] of [['', ''], ['1', '1'], ['31', '31'], [' 7 ', '7']] as const) assert.equal(dayText(typed), text, typed);
  for (const typed of ['32', '0', '05', '4a', '-1', '1.5']) assert.equal(dayText(typed), null, typed);
});

test('formatPeso and plain format cents', () => {
  assert.equal(formatPeso(3500000), '₱35,000');
  assert.equal(formatPeso(194444), '₱1,944.44');
  assert.equal(formatPeso(194450), '₱1,944.50');
  assert.equal(formatPeso(-14233), '-₱142.33');
  assert.equal(formatPeso(-0), '₱0');
  assert.equal(formatPeso(10_000_000_000_055), '₱100,000,000,000.55');
  assert.equal(plain(123456789005), '1,234,567,890.05');
  assert.equal(parseMoney(plain(123456705)), 123456705);
});

test('calendar cells use whole pesos, short when large', () => {
  assert.equal(formatPesoCell(194444, 10_000), '₱1,944');
  assert.equal(formatPesoCell(0, 10_000), '₱0');
  assert.equal(formatPesoCell(3500000, 100_000), '₱35,000');
  assert.equal(formatPesoCell(3525000, 10_000), '₱35.3K');
  assert.equal(formatPesoCell(1_000_000_000, 100_000), '₱10M');
  assert.equal(formatPesoCell(55_431_406_036, 10_000), '₱554M');
});

test('groupDigits adds separators while typing and refuses the rest', () => {
  for (const [typed, shown] of [['35000', '35,000'], ['35,0000', '350,000'], ['1234.5', '1,234.5'], ['12.', '12.'], ['.5', '.5'], ['007', '7'], ['0', '0'], ['', ''], ['₱1,234', '1,234']])
    assert.equal(groupDigits(typed), shown, typed);
  for (const typed of ['12a', '-5', '1.234', '1.2.3', '1e5']) assert.equal(groupDigits(typed), null, typed);
  assert.equal(parseMoney(groupDigits('35000')!), 3500000);
});

test('caretBefore keeps the caret next to the same digit', () => {
  assert.equal(caretBefore('35,000', 0), 6);
  assert.equal(caretBefore('35,000', 2), 4);
  assert.equal(caretBefore('35,000', 3), 2); // before the comma, so backspace removes a digit
  assert.equal(caretBefore('35,000', 5), 0);
});

test('dates', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(weekday('2026-11-01'), 0);
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
});

test('due days', () => {
  const text = (day: number, month: string, today: string) => dueText(dueIn(day, month, today), day, month);
  assert.equal(text(14, '2026-12', '2026-12-14'), 'Due today');
  assert.equal(text(15, '2026-12', '2026-12-14'), 'Due tomorrow');
  assert.equal(text(17, '2026-12', '2026-12-14'), 'Due in 3 days');
  assert.equal(text(28, '2026-12', '2026-12-14'), 'Due on 28 December');
  assert.equal(text(13, '2026-12', '2026-12-14'), 'Late by 1 day');
  assert.equal(text(31, '2026-11', '2026-12-02'), 'Late by 2 days'); // November has 30 days
  assert.equal(text(31, '2027-02', '2027-02-01'), 'Due on 28 February');
  assert.equal(dueDate(31, '2027-02'), 28);
  assert.equal(dueDate(31, '2028-02'), 29);
  assert.equal(dueDate(15, '2027-02'), 15);
});

test('ordinal handles 11 to 13', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '31st']);
});
