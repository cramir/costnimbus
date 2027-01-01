// AWS EC2 Linux, shared tenancy, US East (N. Virginia), 2027-01-01.
// Standard RI tuples contain [recurring USD/hour, upfront USD per instance].
// https://aws.amazon.com/ec2/pricing/reserved-instances/pricing/
export const INSTANCES = [
  {"name": "t3.micro", "family": "General (T3 Burstable)", "vcpus": 2, "ramGB": 1.0, "onDemand": 0.0104, "ri1yrNoUp": [0.0065, 0], "ri1yrPartUp": [0.0031, 27], "ri1yrAllUp": [0.0, 53], "ri3yrNoUp": [0.0045, 0], "ri3yrPartUp": [0.0021, 55], "ri3yrAllUp": [0.0, 103]},
  {"name": "t3.small", "family": "General (T3 Burstable)", "vcpus": 2, "ramGB": 2.0, "onDemand": 0.0208, "ri1yrNoUp": [0.013, 0], "ri1yrPartUp": [0.0062, 54], "ri1yrAllUp": [0.0, 107], "ri3yrNoUp": [0.009, 0], "ri3yrPartUp": [0.0042, 109], "ri3yrAllUp": [0.0, 206]},
  {"name": "t3.medium", "family": "General (T3 Burstable)", "vcpus": 2, "ramGB": 4.0, "onDemand": 0.0416, "ri1yrNoUp": [0.0261, 0], "ri1yrPartUp": [0.0124, 109], "ri1yrAllUp": [0.0, 213], "ri3yrNoUp": [0.018, 0], "ri3yrPartUp": [0.0083, 219], "ri3yrAllUp": [0.0, 411]},
  {"name": "t3.large", "family": "General (T3 Burstable)", "vcpus": 2, "ramGB": 8.0, "onDemand": 0.0832, "ri1yrNoUp": [0.0522, 0], "ri1yrPartUp": [0.0248, 218], "ri1yrAllUp": [0.0, 426], "ri3yrNoUp": [0.0359, 0], "ri3yrPartUp": [0.0166, 437], "ri3yrAllUp": [0.0, 822]},
  {"name": "m6i.large", "family": "General (M6i)", "vcpus": 2, "ramGB": 8.0, "onDemand": 0.096, "ri1yrNoUp": [0.0635, 0], "ri1yrPartUp": [0.03024, 265], "ri1yrAllUp": [0.0, 519], "ri3yrNoUp": [0.04355, 0], "ri3yrPartUp": [0.02016, 530], "ri3yrAllUp": [0.0, 996]},
  {"name": "m6i.xlarge", "family": "General (M6i)", "vcpus": 4, "ramGB": 16.0, "onDemand": 0.192, "ri1yrNoUp": [0.12701, 0], "ri1yrPartUp": [0.06048, 530], "ri1yrAllUp": [0.0, 1038], "ri3yrNoUp": [0.08709, 0], "ri3yrPartUp": [0.04032, 1060], "ri3yrAllUp": [0.0, 1992]},
  {"name": "m6i.2xlarge", "family": "General (M6i)", "vcpus": 8, "ramGB": 32.0, "onDemand": 0.384, "ri1yrNoUp": [0.25402, 0], "ri1yrPartUp": [0.12096, 1060], "ri1yrAllUp": [0.0, 2077], "ri3yrNoUp": [0.17418, 0], "ri3yrPartUp": [0.08064, 2119], "ri3yrAllUp": [0.0, 3984]},
  {"name": "m6i.4xlarge", "family": "General (M6i)", "vcpus": 16, "ramGB": 64.0, "onDemand": 0.768, "ri1yrNoUp": [0.50803, 0], "ri1yrPartUp": [0.24192, 2119], "ri1yrAllUp": [0.0, 4154], "ri3yrNoUp": [0.34836, 0], "ri3yrPartUp": [0.16128, 4238], "ri3yrAllUp": [0.0, 7968]},
  {"name": "c6i.large", "family": "Compute (C6i)", "vcpus": 2, "ramGB": 4.0, "onDemand": 0.085, "ri1yrNoUp": [0.05623, 0], "ri1yrPartUp": [0.02678, 235], "ri1yrAllUp": [0.0, 460], "ri3yrNoUp": [0.03742, 0], "ri3yrPartUp": [0.01732, 455], "ri3yrAllUp": [0.0, 856]},
  {"name": "c6i.xlarge", "family": "Compute (C6i)", "vcpus": 4, "ramGB": 8.0, "onDemand": 0.17, "ri1yrNoUp": [0.11246, 0], "ri1yrPartUp": [0.05355, 469], "ri1yrAllUp": [0.0, 919], "ri3yrNoUp": [0.07484, 0], "ri3yrPartUp": [0.03465, 911], "ri3yrAllUp": [0.0, 1712]},
  {"name": "c6i.2xlarge", "family": "Compute (C6i)", "vcpus": 8, "ramGB": 16.0, "onDemand": 0.34, "ri1yrNoUp": [0.22491, 0], "ri1yrPartUp": [0.1071, 938], "ri1yrAllUp": [0.0, 1839], "ri3yrNoUp": [0.14969, 0], "ri3yrPartUp": [0.0693, 1821], "ri3yrAllUp": [0.0, 3424]},
  {"name": "c6i.4xlarge", "family": "Compute (C6i)", "vcpus": 16, "ramGB": 32.0, "onDemand": 0.68, "ri1yrNoUp": [0.44982, 0], "ri1yrPartUp": [0.2142, 1876], "ri1yrAllUp": [0.0, 3678], "ri3yrNoUp": [0.29938, 0], "ri3yrPartUp": [0.1386, 3642], "ri3yrAllUp": [0.0, 6848]},
  {"name": "r6i.large", "family": "Memory (R6i)", "vcpus": 2, "ramGB": 16.0, "onDemand": 0.126, "ri1yrNoUp": [0.08335, 0], "ri1yrPartUp": [0.03969, 348], "ri1yrAllUp": [0.0, 681], "ri3yrNoUp": [0.05715, 0], "ri3yrPartUp": [0.02646, 695], "ri3yrAllUp": [0.0, 1307]},
  {"name": "r6i.xlarge", "family": "Memory (R6i)", "vcpus": 4, "ramGB": 32.0, "onDemand": 0.252, "ri1yrNoUp": [0.1667, 0], "ri1yrPartUp": [0.07938, 695], "ri1yrAllUp": [0.0, 1363], "ri3yrNoUp": [0.11431, 0], "ri3yrPartUp": [0.05292, 1391], "ri3yrAllUp": [0.0, 2615]},
  {"name": "r6i.2xlarge", "family": "Memory (R6i)", "vcpus": 8, "ramGB": 64.0, "onDemand": 0.504, "ri1yrNoUp": [0.3334, 0], "ri1yrPartUp": [0.15876, 1391], "ri1yrAllUp": [0.0, 2726], "ri3yrNoUp": [0.22861, 0], "ri3yrPartUp": [0.10584, 2781], "ri3yrAllUp": [0.0, 5229]},
  {"name": "r6i.4xlarge", "family": "Memory (R6i)", "vcpus": 16, "ramGB": 128.0, "onDemand": 1.008, "ri1yrNoUp": [0.66679, 0], "ri1yrPartUp": [0.31752, 2781], "ri1yrAllUp": [0.0, 5452], "ri3yrNoUp": [0.45723, 0], "ri3yrPartUp": [0.21168, 5563], "ri3yrAllUp": [0.0, 10458]},
  {"name": "i3.large", "family": "Storage (I3 NVMe)", "vcpus": 2, "ramGB": 15.25, "onDemand": 0.156, "ri1yrNoUp": [0.107, 0], "ri1yrPartUp": [0.051, 444], "ri1yrAllUp": [0.0, 870], "ri3yrNoUp": [0.076, 0], "ri3yrPartUp": [0.035, 922], "ri3yrAllUp": [0.0, 1734]},
  {"name": "i3.xlarge", "family": "Storage (I3 NVMe)", "vcpus": 4, "ramGB": 30.5, "onDemand": 0.312, "ri1yrNoUp": [0.214, 0], "ri1yrPartUp": [0.101, 888], "ri1yrAllUp": [0.0, 1741], "ri3yrNoUp": [0.151, 0], "ri3yrPartUp": [0.07, 1845], "ri3yrAllUp": [0.0, 3468]},
  {"name": "m7g.large", "family": "General (M7g Graviton3)", "vcpus": 2, "ramGB": 8.0, "onDemand": 0.0816, "ri1yrNoUp": [0.054, 0], "ri1yrPartUp": [0.0257, 225], "ri1yrAllUp": [0.0, 441], "ri3yrNoUp": [0.037, 0], "ri3yrPartUp": [0.0171, 450], "ri3yrAllUp": [0.0, 847]},
  {"name": "m7g.xlarge", "family": "General (M7g Graviton3)", "vcpus": 4, "ramGB": 16.0, "onDemand": 0.1632, "ri1yrNoUp": [0.108, 0], "ri1yrPartUp": [0.0514, 450], "ri1yrAllUp": [0.0, 883], "ri3yrNoUp": [0.074, 0], "ri3yrPartUp": [0.0343, 901], "ri3yrAllUp": [0.0, 1693]},
  {"name": "c7g.xlarge", "family": "Compute (C7g Graviton3)", "vcpus": 4, "ramGB": 8.0, "onDemand": 0.145, "ri1yrNoUp": [0.0955, 0], "ri1yrPartUp": [0.0455, 399], "ri1yrAllUp": [0.0, 781], "ri3yrNoUp": [0.0637, 0], "ri3yrPartUp": [0.0295, 775], "ri3yrAllUp": [0.0, 1457]}
] as const;

type Instance = (typeof INSTANCES)[number];
export type Mode = 'onDemand' | 'spot' | Extract<keyof Instance, `ri${string}`>;

export function quote(inst: Instance, key: Mode, count: number, hours: number, spot: number | null) {
  if (key === 'spot' && (spot === null || spot <= 0 || !Number.isFinite(spot))) return null;
  const reserved = key !== 'onDemand' && key !== 'spot';
  const years = key.startsWith('ri3yr') ? 3 : 1;
  const [recurring, upfront] = reserved ? inst[key] : [key === 'spot' ? spot! : inst.onDemand, 0];
  const rate = recurring + upfront / (8760 * years);
  // A reservation is billed continuously, including any idle hours.
  const monthly = count * (reserved ? 730 * recurring + upfront / (12 * years) : recurring * hours);
  const baseline = count * inst.onDemand * hours;
  return {
    monthly, annual: monthly * 12, rate, upfrontCost: upfront * count,
    savings: baseline > 0 ? 1 - monthly / baseline : null, annualSaving: (baseline - monthly) * 12,
  };
}
