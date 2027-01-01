// USD on demand, January 2027. Compute tiers start at cumulative GB-seconds.
const RATES = {
  lambda: {
    perMillion: 0.20, freeRequests: 1_000_000, freeGBs: 400_000,
    x86: [[0, 0.0000166667], [6_000_000_000, 0.000015], [15_000_000_000, 0.0000133334]],
    arm: [[0, 0.0000133334], [7_500_000_000, 0.0000120001], [18_750_000_000, 0.0000106667]],
  },
  azure: { perMillion: 0.20, freeRequests: 1_000_000, freeGBs: 400_000,
    perGBs: 0.000016, minMs: 100, blockMB: 128, maxMB: 1536 },
  cloudRun: { perMillion: 0.40, freeRequests: 2_000_000, freeGiBs: 360_000, freeCPU: 180_000,
    perGiBs: 0.0000025, perCPU: 0.000024, blockMs: 100 },
  workers: { base: 5, includedRequests: 10_000_000, includedCPUms: 30_000_000,
    perMillion: 0.30, perMillionCPUms: 0.02, maxCPUms: 300_000, memoryMB: 128 },
  vercel: { base: 20, credit: 20, perMillion: 0.60, cpuHour: 0.128, gbHour: 0.0106,
    standardGB: 2, performanceGB: 4 },
} as const;

export type Scenario = {
  requests: number; durationMs: number; memoryMB: number; activeMs: number;
  arch: 'x86' | 'arm'; includeFree: boolean; vCPU: 1 | 2;
};

export const DEFAULTS: Scenario = {
  requests: 50_000_000, durationMs: 250, memoryMB: 512, activeMs: 7,
  arch: 'x86', includeFree: true, vCPU: 1,
};

const over = (units: number, included: number) => Math.max(0, units - included);
const roundBlock = (units: number, size: number) => Math.ceil(units / size) * size;
export const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);

function result(id: string, name: string, color: string, costs: Record<string, number>, note: string, excluded = false) {
  const breakdown = Object.entries(costs);
  return { id, name, color, breakdown, note, excluded,
    total: breakdown.reduce((sum, [,amount]) => sum + amount, 0) };
}

export function calculate(s: Scenario) {
  const { requests, durationMs, memoryMB, activeMs, includeFree, arch, vCPU } = s;
  const { lambda, azure, cloudRun, workers, vercel } = RATES;
  const grant = (units: number) => includeFree ? units : 0;
  const requestCost = (r: { freeRequests: number; perMillion: number }) =>
    over(requests, grant(r.freeRequests)) * r.perMillion / 1e6;

  function aws(chip: Scenario['arch']) {
    const gbSeconds = requests * Math.ceil(durationMs) / 1000 * memoryMB / 1024;
    const usage = over(gbSeconds, grant(lambda.freeGBs));
    const tiers = lambda[chip];
    const compute = tiers.reduce((sum, [start, price], i) =>
      sum + over(Math.min(usage, tiers[i+1]?.[0] ?? Infinity), start) * price, 0);
    return result('lambda', 'AWS Lambda (' + (chip === 'arm' ? 'arm64' : 'x86_64') + ')', '#FF9900',
      { Requests: requestCost(lambda), 'Compute tiers': compute },
      'US East (N. Virginia), on-demand duration by architecture.');
  }

  const azureSeconds = requests * Math.max(azure.minMs, Math.ceil(durationMs)) / 1000;
  const azureMB = roundBlock(memoryMB, azure.blockMB);
  const functions = result('azure', 'Azure Functions', '#0078D4',
    { Executions: requestCost(azure), 'Resource consumption': over(azureSeconds * azureMB / 1024,
      grant(azure.freeGBs)) * azure.perGBs },
    memoryMB > azure.maxMB ? 'Consumption supports up to 1,536 MB. Choose a different plan.'
      : 'East US Consumption, ' + azureMB + ' MB billed with a 100 ms minimum.', memoryMB > azure.maxMB);

  // Each modeled request occupies an instance on its own. No shared instance time.
  const runSeconds = requests * roundBlock(durationMs, cloudRun.blockMs) / 1000;
  const runMB = Math.max(512, memoryMB);
  const run = result('gcp', 'Google Cloud Run functions', '#4285F4', {
    Requests: requestCost(cloudRun),
    'Active CPU': over(runSeconds * vCPU, grant(cloudRun.freeCPU)) * cloudRun.perCPU,
    Memory: over(runSeconds * runMB / 1024, grant(cloudRun.freeGiBs)) * cloudRun.perGiBs,
  }, 'us-east1, request billing at ' + vCPU + ' vCPU and ' + runMB + ' MiB. Time rounded up to 100 ms.');

  const active = requests * activeMs;
  const worker = result('workers', 'Cloudflare Workers Paid', '#F48120', {
    Subscription: workers.base,
    'Request overage': over(requests, workers.includedRequests) * workers.perMillion / 1e6,
    'CPU overage': over(active, workers.includedCPUms) * workers.perMillionCPUms / 1e6,
  }, '128 MB per isolate. Paid includes 10M requests and 30M CPU-ms per month.',
  memoryMB > workers.memoryMB || activeMs > workers.maxCPUms);

  const provisioned = memoryMB <= vercel.standardGB * 1024 ? vercel.standardGB : vercel.performanceGB;
  const invocation = requests * vercel.perMillion / 1e6;
  const cpu = active * vercel.cpuHour / 3_600_000;
  const memory = requests * durationMs * provisioned * vercel.gbHour / 3_600_000;
  const fluid = result('vercel', 'Vercel Pro', '#888888', {
    'Platform fee': vercel.base, Invocations: invocation, 'Active CPU': cpu,
    'Provisioned memory': memory, 'Applied usage credit': -Math.min(vercel.credit, invocation + cpu + memory),
  }, 'Fluid compute in iad1, ' + provisioned + ' GB provisioned. Assumes the full $20 credit is available.');

  const x86 = aws('x86'), arm = aws('arm');
  const providers = [arch === 'arm' ? arm : x86, functions, run, worker, fluid]
    .sort((a,b) => Number(a.excluded) - Number(b.excluded) || a.total - b.total);
  const eligible = providers.filter(p => !p.excluded);
  const lowest = eligible[0].total;
  return { providers, lowest, winners: eligible.filter(p => cents(p.total) === cents(lowest)),
    highest: Math.max(...eligible.map(p => p.total)), x86, arm };
}
