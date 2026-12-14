import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestSavings } from './plan.ts';

test('suggestSavings gives 20%, and less when little is left', () => {
  assert.equal(suggestSavings(15_000_00, 0, 9_500_00), 3_000_00);
  assert.equal(suggestSavings(15_000_00, 500_00, 9_000_00), 2_500_00); // money kept aside counts as saved
  assert.equal(suggestSavings(15_000_00, 0, 2_000_00), 800_00); // high bills, or much already spent
  assert.equal(suggestSavings(15_000_00, 4_000_00, 5_000_00), 0);
  assert.equal(suggestSavings(15_000_00, 0, 0), 0);
  assert.equal(suggestSavings(15_000_00, 0, -500_00), 0);
});

test('suggestSavings rounds down', () => {
  assert.equal(suggestSavings(15_777_00, 0, 15_777_00), 3_100_00);
  assert.equal(suggestSavings(499_00, 0, 499_00), 90_00);
  assert.equal(suggestSavings(40_00, 0, 40_00), 0);
});
