import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, money, parseMoney, plain, weekday } from './format.ts';

test('parseMoney reads what people type', () => {
  for (const [text, cents] of [['32,000', 3200000], ['$1,234.5', 123450], ['0.29', 29], ['.5', 50], ['12.', 1200], ['0', 0]] as const)
    assert.equal(parseMoney(text), cents, text);
  for (const text of ['', '.', 'abc', '-5', '1.234', '1e5', '1.2.3']) assert.equal(parseMoney(text), null, text);
});

test('money and plain format cents', () => {
  assert.equal(money(427000), '$4,270');
  assert.equal(money(-14233), '−$142.33');
  assert.equal(plain(123456789005), '1,234,567,890.05');
  assert.equal(parseMoney(plain(123456705)), 123456705);
});

test('dates', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(weekday('2026-11-01'), 0);
});
