// USD list prices checked 2027-01-01. AWS us-east-1, Azure eastus, GCP us-east1.
export const INSTANCE_TYPES = [
  {"id": "micro", "label": "Micro \u00b7 1 GiB \u00b7 AWS and GCP 2 vCPU, Azure 1", "aws": {"name": "t3.micro", "hr": 0.0104}, "azure": {"name": "B1s", "hr": 0.0104}, "gcp": {"name": "e2-micro", "hr": 0.008376428}},
  {"id": "small", "label": "2 vCPU / 4 GiB \u2014 Small", "aws": {"name": "t3.medium", "hr": 0.0416}, "azure": {"name": "B2s", "hr": 0.0416}, "gcp": {"name": "e2-medium", "hr": 0.03350571}},
  {"id": "standard-2", "label": "2 vCPU / 8 GiB \u2014 Standard", "aws": {"name": "m5.large", "hr": 0.096}, "azure": {"name": "D2s v5", "hr": 0.096}, "gcp": {"name": "n2-standard-2", "hr": 0.097118}},
  {"id": "standard-4", "label": "4 vCPU / 16 GiB \u2014 Standard", "aws": {"name": "m5.xlarge", "hr": 0.192}, "azure": {"name": "D4s v5", "hr": 0.192}, "gcp": {"name": "n2-standard-4", "hr": 0.194236}},
  {"id": "standard-8", "label": "8 vCPU / 32 GiB \u2014 Standard", "aws": {"name": "m5.2xlarge", "hr": 0.384}, "azure": {"name": "D8s v5", "hr": 0.384}, "gcp": {"name": "n2-standard-8", "hr": 0.388472}},
  {"id": "compute-4", "label": "Compute \u00b7 4 vCPU \u00b7 AWS and Azure 8 GiB, GCP 16 GiB", "aws": {"name": "c5.xlarge", "hr": 0.17}, "azure": {"name": "F4s v2", "hr": 0.169}, "gcp": {"name": "c2-standard-4", "hr": 0.208808}},
  {"id": "memory-4", "label": "4 vCPU / 32 GiB \u2014 Memory Optimized", "aws": {"name": "r5.xlarge", "hr": 0.252}, "azure": {"name": "E4s v5", "hr": 0.252}, "gcp": {"name": "n2-highmem-4", "hr": 0.262028}}
] as const;

// Each pair is [starting cumulative monthly units, marginal USD per unit].
// AWS and Azure publish GB. Google publishes GiB. Input counts use each meter's units.
// Egress assumes the shared monthly allowance remains available to this workload.
export const RATES = {
  "aws": {
    "storage": [[0, 0.023], [51200, 0.022], [512000, 0.021]],
    "egress": [[0, 0], [100, 0.09], [10340, 0.085], [51300, 0.07], [153700, 0.05]],
    "db": {"service": "RDS db.m5.large · gp2", "computeHr": 0.171, "storageGBMo": 0.115}
  },
  "azure": {
    "storage": [[0, 0.0208], [51200, 0.019968], [512000, 0.019136]],
    "egress": [[0, 0], [100, 0.087], [10100, 0.083], [50100, 0.07], [150100, 0.05]],
    "db": {"service": "MySQL Flexible GP Dadsv5", "vCoreHr": 0.0855, "storageGBMo": 0.115}
  },
  "gcp": {
    "storage": [[0, 0.020]],
    "egress": [[0, 0], [1, 0.12], [1024, 0.11], [10240, 0.08]],
    "db": {"service": "Cloud SQL Enterprise · SSD", "vCpuHr": 0.0413, "ramGiBHr": 0.007, "storageGBMo": 0.17}
  }
} as const;

export const DB_RATES = {
  aws: RATES.aws.db,
  azure: { ...RATES.azure.db, computeHr: 2 * RATES.azure.db.vCoreHr },
  gcp: { ...RATES.gcp.db, computeHr: 2 * RATES.gcp.db.vCpuHr + 8 * RATES.gcp.db.ramGiBHr },
};

export function tierCost(units: number, tiers: readonly (readonly [number, number])[]) {
  return tiers.reduce((total, [start, price], i) => {
    const end = Math.min(units, tiers[i + 1]?.[0] ?? units);
    return total + Math.max(0, end - start) * price;
  }, 0);
}

export function dbCost(cloud: keyof typeof RATES, instances: number, hours: number, storage: number) {
  const db = DB_RATES[cloud];
  return instances * (db.computeHr * hours + db.storageGBMo * storage);
}

// Preserve the nine-place source rates until the final currency rounding.
export const cents = (usd: number) => Math.round(Math.round(usd * 1e9) / 1e7);

export function rankMonthly(totals: Record<keyof typeof RATES, number>) {
  const ids = Object.keys(totals) as (keyof typeof RATES)[];
  const values = Object.values(totals);
  const low = Math.min(...values);
  const high = Math.max(...values);
  return {
    winners: ids.filter(id => cents(totals[id]) === cents(low)),
    minTotal: cents(low) / 100,
    maxTotal: cents(high) / 100,
    savings: (cents(high) - cents(low)) / 100,
    annualDifference: (cents(high * 12) - cents(low * 12)) / 100,
  };
}
