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
  return breakdown(Math.max(0, storageGB - 10) * BACKBLAZE_B2_STORAGE_RATE, Math.max(0, egressGB - 3 * storageGB) * 0.01, 0, 0);
}

export function s3Estimate(storageGB: number, gets: number, puts: number, egressGB: number) {
  return breakdown(storageGB * 0.023, Math.max(0, egressGB - 100) * 0.09, gets / 10_000 * 0.004, puts / 1_000 * 0.005);
}
