import assert from 'node:assert/strict';
import test from 'node:test';
import * as target from '../src/app/calculators/storage/pricing.ts';

const cases = [
  [
    110,
    336,
    76
  ],
  [
    510,
    1530,
    348
  ],
  [
    10,
    30,
    0
  ],
  [
    10,
    31,
    1
  ],
  [
    109,
    327,
    69
  ],
  [
    111,
    333,
    70
  ],
  [
    0,
    0,
    0
  ],
  [
    20,
    0,
    7
  ],
  [
    30,
    95,
    19
  ],
  [
    10,
    40,
    10
  ]
];

test('Round B2 totals consistently at half a cent', () => {
  for (const row of cases) {
    const actual = Number(target.formatMonthlyUsd(target.backblazeB2Cost(row[0], row[1]).total).replace(/[^0-9]/gu, ''));
    assert.strictEqual(actual, row.at(-1), 'Regression mismatch');
  }
});
