// USD, US East (N. Virginia). Each engine has its own on-demand rates.
// The Aurora column covers Standard, MySQL 3.x and PostgreSQL 17.4+.
// A null entry means the class is outside this engine/version's supported set.
export const RATES = {
  "MySQL": {
    "db.t3.micro":    { "single": 0.017, "multi": 0.034, "aurora": null },
    "db.t3.small":    { "single": 0.034, "multi": 0.068, "aurora": null },
    "db.t3.medium":   { "single": 0.068, "multi": 0.136, "aurora": 0.082 },
    "db.r6g.large":   { "single": 0.215, "multi": 0.430, "aurora": 0.260 },
    "db.r6g.xlarge":  { "single": 0.430, "multi": 0.859, "aurora": 0.519 },
    "db.r6g.2xlarge": { "single": 0.859, "multi": 1.718, "aurora": 1.038 },
    "db.r6g.4xlarge": { "single": 1.718, "multi": 3.437, "aurora": 2.076 }
  },
  "PostgreSQL": {
    "db.t3.micro":    { "single": 0.018, "multi": 0.036, "aurora": null },
    "db.t3.small":    { "single": 0.036, "multi": 0.072, "aurora": null },
    "db.t3.medium":   { "single": 0.072, "multi": 0.145, "aurora": 0.082 },
    "db.r6g.large":   { "single": 0.225, "multi": 0.450, "aurora": 0.260 },
    "db.r6g.xlarge":  { "single": 0.450, "multi": 0.899, "aurora": 0.519 },
    "db.r6g.2xlarge": { "single": 0.899, "multi": 1.798, "aurora": 1.038 },
    "db.r6g.4xlarge": { "single": 1.798, "multi": 3.597, "aurora": 2.076 }
  },
  "gp2": { "single": 0.115, "multi": 0.230 },
  "standard": { "storage": 0.10, "ioPerMillion": 0.20, "acuHour": 0.12 },
  "scale": { "cuHour": 0.222, "storage": 0.35, "maxCU": 56 },
  "vitess": {
    "PS-10":   { "cpu": "1/8", "ram": 1,   "monthly": 39 },
    "PS-20":   { "cpu": "1/4", "ram": 2,   "monthly": 59 },
    "PS-40":   { "cpu": "1/2", "ram": 4,   "monthly": 99 },
    "PS-80":   { "cpu": "1",   "ram": 8,   "monthly": 179 },
    "PS-160":  { "cpu": "2",   "ram": 16,  "monthly": 349 },
    "PS-320":  { "cpu": "4",   "ram": 32,  "monthly": 699 },
    "PS-640":  { "cpu": "8",   "ram": 64,  "monthly": 1399 },
    "PS-1280": { "cpu": "16",  "ram": 128, "monthly": 2799 }
  }
} as const;

export type Engine = 'MySQL' | 'PostgreSQL';
export type Instance = keyof typeof RATES.MySQL;
export type Vitess = keyof typeof RATES.vitess;
export const sizes: Record<Instance, string> = {
  'db.t3.micro': '2 vCPU / 1 GiB', 'db.t3.small': '2 vCPU / 2 GiB',
  'db.t3.medium': '2 vCPU / 4 GiB', 'db.r6g.large': '2 vCPU / 16 GiB',
  'db.r6g.xlarge': '4 vCPU / 32 GiB', 'db.r6g.2xlarge': '8 vCPU / 64 GiB',
  'db.r6g.4xlarge': '16 vCPU / 128 GiB',
};

export const ranges = {
  storage: { label: 'Monthly storage', unit: ' GB', min: 20, max: 10000, step: 10, initial: 100 },
  hours: { label: 'Billed hours per node', unit: ' h', min: 1, max: 744, step: 1, initial: 730 },
  replicas: { label: 'Read replicas', unit: '', min: 0, max: 5, step: 1, initial: 1 },
  io: { label: 'Aurora cluster I/O requests', unit: 'M', min: 0, max: 2000, step: 1, initial: 100 },
  acu: { label: 'Average ACUs per active Aurora node', unit: ' ACU', min: 0.5, max: 128, step: 0.5, initial: 2 },
  cu: { label: 'Average CUs per active Neon compute', unit: ' CU', min: 0.25, max: RATES.scale.maxCU, step: 0.25, initial: 1 },
};

export type Inputs = Record<keyof typeof ranges, number> & {
  engine: Engine;
  instance: Instance;
  ha: boolean;
  cluster: Vitess;
  storageQuote: string;
};

export const DEFAULTS: Inputs = {
  engine: 'MySQL', instance: 'db.t3.medium', ha: true, cluster: 'PS-40', storageQuote: '',
  storage: ranges.storage.initial, hours: ranges.hours.initial, replicas: ranges.replicas.initial,
  io: ranges.io.initial, acu: ranges.acu.initial, cu: ranges.cu.initial,
};

export function update(inputs: Inputs, change: Partial<Inputs>): Inputs {
  const next = { ...inputs, ...change };
  if (next.storage !== inputs.storage || next.cluster !== inputs.cluster) next.storageQuote = '';
  return next;
}

export function quoteUSD(input: string) {
  const raw = input.trim();
  return /^(?:[0-9]{1,9}(?:\.[0-9]{1,2})?|\.[0-9]{1,2})$/.test(raw) ? Number(raw) : null;
}

function cost(compute: number, replicas: number, storage: number, io = 0) {
  return { compute, replicas, storage, io, total: compute + replicas + storage + io };
}

export function calculate(input: Inputs) {
  const { engine, instance, ha, hours, replicas, storage, acu, cu, io } = input;
  const offer = RATES[engine][instance];
  const kind = ha ? 'multi' : 'single';
  // Multi-AZ is the writer plus one standby. Each separate reader is Single-AZ.
  const rds = cost(offer[kind] * hours, replicas * offer.single * hours,
    storage * (RATES.gp2[kind] + replicas * RATES.gp2.single));

  // One reader in another AZ can serve reads AND provide failover.
  const readers = Math.max(replicas, ha ? 1 : 0);
  const auroraCost = (hourly: number) => cost(hourly * hours, readers * hourly * hours,
    storage * RATES.standard.storage, io * RATES.standard.ioPerMillion);
  const provisioned = offer.aurora === null ? null : auroraCost(offer.aurora);
  const serverless = auroraCost(acu * RATES.standard.acuHour);

  const neonCompute = cu * RATES.scale.cuHour * hours;
  const neon = cost(neonCompute, replicas * neonCompute, storage * RATES.scale.storage);
  const cluster = RATES.vitess[input.cluster].monthly;
  const quote = quoteUSD(input.storageQuote);
  const vitess = quote === null ? null : cost(cluster, 0, quote);
  return { rds, readers, provisioned, serverless, neon, cluster, vitess };
}
