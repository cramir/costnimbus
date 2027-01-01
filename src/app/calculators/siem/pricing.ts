// USD. Keep each public rate in its platform record. The release check reads
// these properties from source and the deployed JS without executing it.
export const RATES = {
  splunk: {
    id: 'splunk',
    model: 'per-gb',
    pricePerGB: 206.62,
    pricePerGBAt100: 147.58,
  },
  sentinel: {
    id: 'sentinel',
    model: 'per-gb',
    pricePerGB: 4.30,
    pricePerGBAt100: 2.96,
    storagePricePerGBMonth: 0.10,
  },
  elastic: {
    id: 'elastic',
    model: 'deployment',
    basicLicense: 0,
    ec2Hourly: 0.4032,
    gp3Monthly: 0.08,
    s3First: 0.023,
    s3Next: 0.022,
    s3Over: 0.021,
    hostedStarting: 99,
    essentialsIngest: 0.09,
    essentialsRetention: 0.017,
    completeIngest: 0.11,
    completeRetention: 0.019,
  },
} as const;

export const CARE_RATE = 150;
export const ELASTIC_MODES = {
  basic: 'Self-managed Basic',
  hosted: 'Cloud Hosted',
  essentials: 'Serverless Essentials',
  complete: 'Serverless Complete',
  perHost: 'Custom per-host contract',
} as const;
export type ElasticMode = keyof typeof ELASTIC_MODES;
export const SENTINEL_MODES = { payg: 'Pay as you go', commitment: '100 GB/day commitment' } as const;
export type SentinelMode = keyof typeof SENTINEL_MODES;

export interface Scenario {
  gb: number;
  hosts: number;
  days: number;
  managedHours: number;
  hostedQuote: number | null;
  hostRate: number | null;
  sentinelMode: SentinelMode;
  elasticMode: ElasticMode;
}

export const DEFAULTS: Scenario = {
  gb: 50, hosts: 100, days: 90, managedHours: 20,
  hostedQuote: null, hostRate: null,
  sentinelMode: 'payg', elasticMode: 'basic',
};

export function validQuote(amount: number | null): amount is number {
  return amount !== null && Number.isFinite(amount) && amount > 0 && amount <= 1e9;
}

function estimate(license: number, compute: number, storage: number, hours: number) {
  const labor = hours * CARE_RATE;
  return { license, compute, storage, hours, labor, total: license + compute + storage + labor };
}
export type Estimate = ReturnType<typeof estimate>;

// S3 Standard in N. Virginia, assuming no other account storage in the tiers.
export function snapshots(gb: number) {
  const r = RATES.elastic;
  return Math.min(gb, 51200) * r.s3First
    + Math.min(Math.max(0, gb - 51200), 460800) * r.s3Next
    + Math.max(0, gb - 512000) * r.s3Over;
}

export function calculate(s: Scenario) {
  const { gb, days, hosts, managedHours } = s;
  const { splunk, sentinel, elastic } = RATES;
  const monthly = gb * 30;
  const extraGB = gb * Math.max(0, days - 90);
  const retention = extraGB * sentinel.storagePricePerGBMonth;
  // The commitment is a daily minimum. The same effective rate applies to overage.
  const sentinelOptions = {
    payg: estimate(monthly * sentinel.pricePerGB, 0, retention, 20),
    commitment: estimate(Math.max(100, gb) * 30 * sentinel.pricePerGBAt100, 0, retention, 20),
  };
  // Illustrative capacity assumptions. One master and one Kibana node
  // in addition to at least three data nodes. No allowance for HA or egress.
  const nodes = Math.max(3, Math.ceil(gb / 25)) + 2;
  const hotGB = gb * Math.min(days, 30) * 1.1 * 2;
  const snapshotGB = gb * Math.max(0, days - 30) * 1.1;
  const hot = hotGB * elastic.gp3Monthly;
  const cold = snapshots(snapshotGB);
  // Serverless advertised floors. Steady state, one retained GB per ingested GB.
  const retained = gb * days;
  const elasticOptions = {
    basic: estimate(elastic.basicLicense, nodes * 730 * elastic.ec2Hourly, hot + cold, 30),
    hosted: validQuote(s.hostedQuote) ? estimate(s.hostedQuote, 0, 0, managedHours) : null,
    essentials: estimate(monthly * elastic.essentialsIngest, 0, retained * elastic.essentialsRetention, managedHours),
    complete: estimate(monthly * elastic.completeIngest, 0, retained * elastic.completeRetention, managedHours),
    perHost: validQuote(s.hostRate) ? estimate(s.hostRate * hosts, 0, 0, managedHours) : null,
  };
  const costs = {
    splunk: estimate(gb * (gb >= 100 ? splunk.pricePerGBAt100 : splunk.pricePerGB), 0, 0, 40),
    sentinel: sentinelOptions[s.sentinelMode],
    elastic: elasticOptions[s.elasticMode],
    wazuh: estimate(0, 400, snapshots(extraGB), 60),
  };
  const priced = (Object.keys(costs) as (keyof typeof costs)[]).flatMap(id => {
    const cost = costs[id];
    return cost ? [{id, cost}] : [];
  });
  const lowest = Math.min(...priced.map(row => row.cost.total));
  // Highlight ties at displayed USD precision. A missing quote can never win.
  const winners = priced.filter(row => Math.round(row.cost.total) === Math.round(lowest)).map(row => row.id);
  return { costs, winners, lowest, sentinelOptions, elasticOptions, nodes, hot, cold, hotGB, snapshotGB };
}
