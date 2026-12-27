export const BACKBLAZE_B2_STORAGE_RATE = 0.00695;

export const R2_STANDARD_RATES = {
  earlier: 0.015,
  updated: 0.0185,
} as const;

export type R2Rate = keyof typeof R2_STANDARD_RATES;

export function defaultR2Rate(now: Date): R2Rate {
  // During the transition, default to the rate for existing subscriptions.
  return now.toISOString().slice(0, 10) >= '2027-03-15' ? 'updated' : 'earlier';
}

const fromMicros = (amount: number) => amount / 1_000_000;
const monthlyUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatMonthlyUsd = (amount: number) => monthlyUsd.format(amount);

function breakdown(storageCost: number, egressCost: number, getCost: number, putCost: number) {
  return { storageCost, egressCost, getCost, putCost, total: storageCost + egressCost + getCost + putCost };
}

export function r2StandardCost(rate: R2Rate, storageGB: number, gets: number, puts: number) {
  const storageMicros = Math.ceil(Math.max(0, storageGB - 10)) * Math.round(R2_STANDARD_RATES[rate] * 1_000_000);
  const getMicros = Math.ceil(Math.max(0, gets - 10_000_000) / 1_000_000) * 360_000;
  const putMicros = Math.ceil(Math.max(0, puts - 1_000_000) / 1_000_000) * 4_500_000;
  return {
    ...breakdown(fromMicros(storageMicros), 0, fromMicros(getMicros), fromMicros(putMicros)),
    total: fromMicros(storageMicros + getMicros + putMicros),
  };
}

export function backblazeB2Cost(storageGB: number, egressGB: number) {
  const storageMicros = Math.max(0, storageGB - 10) * Math.round(BACKBLAZE_B2_STORAGE_RATE * 1_000_000);
  const egressMicros = Math.max(0, egressGB - 3 * storageGB) * 10_000;
  return {
    ...breakdown(fromMicros(storageMicros), fromMicros(egressMicros), 0, 0),
    total: fromMicros(storageMicros + egressMicros),
  };
}

// Inputs are decimal GB; AWS quotes its rates per binary GB (GiB).
const GIB_PER_GB = 1_000_000_000 / 2 ** 30;
const GIB_PER_TIB = 1024;

function marginalCost(gib: number, tiers: ReadonlyArray<readonly [width: number, rate: number]>) {
  let remaining = Math.max(0, gib);
  let cost = 0;
  for (const [width, rate] of tiers) {
    const units = Math.min(remaining, width);
    cost += units * rate;
    remaining -= units;
    if (remaining <= 0) break;
  }
  return cost;
}

export function s3Estimate(storageGB: number, gets: number, puts: number, egressGB: number) {
  const storage = marginalCost(storageGB * GIB_PER_GB, [
    [50 * GIB_PER_TIB, 0.023],
    [450 * GIB_PER_TIB, 0.022],
    [Infinity, 0.021],
  ]);
  // Assumes the shared allowance is unused and no other usage occupies a paid tier.
  const egress = marginalCost(egressGB * GIB_PER_GB - 100, [
    [10 * GIB_PER_TIB, 0.09],
    [40 * GIB_PER_TIB, 0.085],
    [100 * GIB_PER_TIB, 0.07],
    [Infinity, 0.05],
  ]);
  return breakdown(storage, egress, gets / 1_000 * 0.0004, puts / 1_000 * 0.005);
}
