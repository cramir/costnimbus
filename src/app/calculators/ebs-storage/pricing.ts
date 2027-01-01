// ─── Volume Type Definitions ─────────────────────────────────────────────────

interface VolumeType {
  key: string;
  name: string;
  provider: string;
  providerColor: string;
  basePerGB: number;
  iopsIncluded: number;
  iopsMax: number;
  iopsAdjustable: boolean;
  iopsCostAbove: number;
  iopsCostTier2?: { above: number; rate: number };
  throughputIncludedMBs: number;
  throughputMax: number;
  throughputAdjustable: boolean;
  throughputCostAbove: number;
  bestFor: string;
}

// Azure East US, single-mounted Standard SSD LRS. Caps apply per disk per hour.
const STANDARD_SSD = [
  { sku: 'E1', gib: 4, monthly: 0.3, cap: 13600 },
  { sku: 'E2', gib: 8, monthly: 0.6, cap: 26800 },
  { sku: 'E3', gib: 16, monthly: 1.2, cap: 53200 },
  { sku: 'E4', gib: 32, monthly: 2.4, cap: 86800 },
  { sku: 'E6', gib: 64, monthly: 4.8, cap: 162400 },
  { sku: 'E10', gib: 128, monthly: 9.6, cap: 294400 },
  { sku: 'E15', gib: 256, monthly: 19.2, cap: 548000 },
  { sku: 'E20', gib: 512, monthly: 38.4, cap: 1004000 },
  { sku: 'E30', gib: 1024, monthly: 76.8, cap: 1658400 },
  { sku: 'E40', gib: 2048, monthly: 153.6, cap: 1786000 },
  { sku: 'E50', gib: 4096, monthly: 307.2, cap: 3156800 },
  { sku: 'E60', gib: 8192, monthly: 614.4, cap: 5555000 },
  { sku: 'E70', gib: 16384, monthly: 1228.8, cap: 8758600 },
  { sku: 'E80', gib: 32767, monthly: 2457.6, cap: 18956800 },
];
const STANDARD_SSD_PER_10K = 0.002;

const VOLUME_TYPES: VolumeType[] = [
  {
    key: 'gp3', name: 'gp3 (General Purpose SSD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.08, iopsIncluded: 3000, iopsMax: 80000, iopsAdjustable: true,
    iopsCostAbove: 0.005, throughputIncludedMBs: 125, throughputMax: 2000,
    throughputAdjustable: true, throughputCostAbove: 0.04,
    bestFor: 'Most workloads — best price/performance',
  },
  {
    key: 'gp2', name: 'gp2 (General Purpose SSD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.10, iopsIncluded: 16000, iopsMax: 16000, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 250, throughputMax: 250,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Legacy — gp3 is almost always cheaper',
  },
  {
    key: 'io2', name: 'io2 (Provisioned IOPS SSD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.125, iopsIncluded: 0, iopsMax: 64000, iopsAdjustable: true,
    iopsCostAbove: 0.065,
    iopsCostTier2: { above: 32000, rate: 0.0455 },
    throughputIncludedMBs: 1000, throughputMax: 1000,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Databases needing >16K IOPS, 99.999% durability',
  },
  {
    key: 'io1', name: 'io1 (Provisioned IOPS SSD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.125, iopsIncluded: 0, iopsMax: 64000, iopsAdjustable: true,
    iopsCostAbove: 0.065, throughputIncludedMBs: 1000, throughputMax: 1000,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Legacy — io2 has same price + better durability',
  },
  {
    key: 'st1', name: 'st1 (Throughput Optimized HDD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.045, iopsIncluded: 500, iopsMax: 500, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 40, throughputMax: 40,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Big data, Kafka, data warehouses',
  },
  {
    key: 'sc1', name: 'sc1 (Cold HDD)', provider: 'AWS', providerColor: '#FF9900',
    basePerGB: 0.015, iopsIncluded: 250, iopsMax: 250, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 12, throughputMax: 12,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Cold archives, infrequent access',
  },
  {
    key: 'azure-premium-v2', name: 'Premium SSD v2', provider: 'Azure', providerColor: '#0078D4',
    basePerGB: 0.08030, iopsIncluded: 3000, iopsMax: 80000, iopsAdjustable: true,
    iopsCostAbove: 0.00511, throughputIncludedMBs: 125, throughputMax: 2000,
    throughputAdjustable: true, throughputCostAbove: 0.04015,
    bestFor: 'Azure equivalent of gp3 — flexible performance',
  },
  {
    key: 'azure-standard-ssd', name: 'Standard SSD', provider: 'Azure', providerColor: '#0078D4',
    basePerGB: 0, iopsIncluded: 500, iopsMax: 500, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 60, throughputMax: 60,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'Azure budget option for light I/O workloads',
  },
  {
    key: 'gcp-pd-balanced', name: 'PD-Balanced', provider: 'GCP', providerColor: '#4285F4',
    basePerGB: 0.10, iopsIncluded: 15000, iopsMax: 15000, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 240, throughputMax: 240,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'GCP general purpose — balanced price/performance',
  },
  {
    key: 'gcp-pd-ssd', name: 'PD-SSD', provider: 'GCP', providerColor: '#4285F4',
    basePerGB: 0.17, iopsIncluded: 0, iopsMax: 0, iopsAdjustable: false,
    iopsCostAbove: 0, throughputIncludedMBs: 240, throughputMax: 1200,
    throughputAdjustable: false, throughputCostAbove: 0,
    bestFor: 'GCP high-performance SSD',
  },
];

function calcMonthlyCost(vol: VolumeType, sizeGB: number, iops: number, throughputMBs: number, hours: number): number {
  const fraction = hours / MODELED_MONTH_HOURS;
  let cost = vol.basePerGB * sizeGB * fraction;

  // IOPS cost
  if (vol.iopsCostAbove > 0) {
    const billableIops = Math.max(0, iops - vol.iopsIncluded);
    if (vol.iopsCostTier2 && iops > vol.iopsCostTier2.above) {
      const tier1Iops = Math.min(billableIops, vol.iopsCostTier2.above - vol.iopsIncluded);
      const tier2Iops = iops - vol.iopsCostTier2.above;
      cost += (tier1Iops * vol.iopsCostAbove + tier2Iops * vol.iopsCostTier2.rate) * fraction;
    } else {
      cost += billableIops * vol.iopsCostAbove * fraction;
    }
  }

  // Throughput cost
  if (vol.throughputCostAbove > 0 && vol.throughputAdjustable) {
    const billableThroughput = Math.max(0, throughputMBs - vol.throughputIncludedMBs);
    cost += billableThroughput * vol.throughputCostAbove * fraction;
  }

  return cost;
}

// The validated comparison covers standard regional gp2 and gp3, not Outposts
// or Adaptive/Multi-AZ volumes. Other existing rows remain illustrative only.
type Match = 'eligible' | 'does-not-meet' | 'unverified';
export const MODELED_MONTH_HOURS = 730;

export function estimateVolume(vol: VolumeType, sizeGiB: number, targetIops: number,
  targetMiBs: number, provisionedHours: number, volumes: number, transactionsPerHour = 0) {
  let effectiveIops: number;
  let effectiveThroughput: number;
  let match: Match = 'unverified';
  let reason = 'Illustrative only; performance and billing constraints not validated for this volume type.';
  let priceable = true;
  let tierCost: number | undefined;

  if (vol.key === 'gp3') {
    // Bill the minimum valid provisioned configuration meeting both targets.
    effectiveThroughput = Math.max(125, targetMiBs);
    effectiveIops = Math.max(3000, targetIops, Math.ceil(effectiveThroughput / 0.25));
    const maxIops = Math.min(80000, Math.max(3000, 500 * sizeGiB));
    if (sizeGiB < 1 || sizeGiB > 65536 || effectiveThroughput > 2000 || effectiveIops > maxIops) {
      match = 'does-not-meet';
      reason = `Not available at this size: gp3 supports up to ${maxIops.toLocaleString('en-US')} IOPS and 2,000 MiB/s, subject to the IOPS/throughput ratio.`;
      priceable = false;
    } else {
      match = 'eligible';
      reason = effectiveIops > Math.max(3000, targetIops)
        ? `Requires ${effectiveIops.toLocaleString('en-US')} provisioned IOPS for ${effectiveThroughput} MiB/s (included in price).`
        : 'Meets requested volume specifications.';
    }
  } else if (vol.key === 'azure-standard-ssd') {
    const tier = STANDARD_SSD.find(disk => sizeGiB <= disk.gib);
    // The performance target is not the transaction count.
    effectiveIops = 0;
    effectiveThroughput = 0;
    priceable = !!tier && sizeGiB >= 1 && Number.isSafeInteger(transactionsPerHour) && transactionsPerHour >= 0;
    if (priceable && tier) {
      const paid = Math.min(transactionsPerHour, tier.cap);
      tierCost = tier.monthly * provisionedHours / MODELED_MONTH_HOURS
        + paid / 10000 * STANDARD_SSD_PER_10K * provisionedHours;
      reason = 'East US LRS · ' + tier.sku + ' (' + tier.gib.toLocaleString('en-US') + ' GiB) · '
        + (transactionsPerHour ? paid.toLocaleString('en-US') + ' paid transactions per disk-hour after cap.'
          : 'Storage only. Enter transactions per hour to include I/O.');
    } else {
      reason = 'Check disk capacity and enter a whole number of transactions per hour.';
    }
  } else if (vol.key === 'azure-premium-v2') {
    effectiveThroughput = Math.max(125, Math.ceil(targetMiBs * 2 ** 20 / 1_000_000));
    effectiveIops = Math.max(3000, targetIops, effectiveThroughput * 4);
    const maxIops = Math.min(80000, Math.max(3000, 500 * sizeGiB));
    priceable = sizeGiB >= 1 && sizeGiB <= 65536 && effectiveIops <= maxIops && effectiveThroughput <= 2000;
    reason = priceable
      ? `East US LRS · ${effectiveIops.toLocaleString('en-US')} IOPS and ${effectiveThroughput} MB/s. Throughput rounded up to whole decimal MB/s.`
      : 'The requested performance exceeds the Premium SSD v2 size or throughput limits.';
  } else if (vol.key === 'gp2') {
    effectiveIops = Math.min(Math.max(3 * sizeGiB, 100), 16000);
    // Do not count burst throughput or burst IOPS as sustained capacity.
    // Each SSD operation transfers at most 256 KiB. A smaller disk may
    // require burst credits even to reach its advertised throughput ceiling.
    effectiveThroughput = Math.min(sizeGiB <= 170 ? 128 : 250, effectiveIops * 0.25);
    priceable = sizeGiB >= 1 && sizeGiB <= 16384;
    match = priceable && effectiveIops >= targetIops && effectiveThroughput >= targetMiBs
      ? 'eligible' : 'does-not-meet';
    reason = !priceable ? 'The modeled gp2 size range is 1 to 16,384 GiB.'
      : match === 'eligible' ? 'Meets requested volume specifications without burst credits.'
      : 'Baseline performance does not meet the requested targets (burst performance is excluded).';
  } else {
    if (vol.provider === 'GCP') {
      priceable = sizeGiB >= 10 && sizeGiB <= 65536;
      reason = priceable
        ? 'Iowa zonal capacity. I/O is included. Check performance against disk size and VM limits.'
        : 'Zonal Persistent Disk requires 10 to 65,536 GiB.';
    } else if (vol.key === 'st1' || vol.key === 'sc1') {
      priceable = sizeGiB >= 125 && sizeGiB <= 16384;
      if (!priceable) reason = 'HDD capacity must be between 125 and 16,384 GiB.';
    } else if (vol.key === 'io1' || vol.key === 'io2') {
      const maxSize = vol.key === 'io1' ? 16384 : 65536;
      const ratio = vol.key === 'io1' ? 50 : 1000;
      priceable = sizeGiB >= 4 && sizeGiB <= maxSize && targetIops >= 100
        && targetIops <= Math.min(vol.iopsMax, sizeGiB * ratio);
      if (!priceable) reason = 'Check disk size and IOPS. This estimate requires at least 4 GiB, up to '
        + ratio.toLocaleString('en-US') + ' IOPS per GiB and 100 to 64,000 IOPS per disk.';
    }
    effectiveIops = vol.iopsAdjustable ? Math.max(vol.iopsIncluded, Math.min(targetIops, vol.iopsMax)) : vol.iopsIncluded;
    effectiveThroughput = vol.throughputAdjustable
      ? Math.max(vol.throughputIncludedMBs, Math.min(targetMiBs, vol.throughputMax))
      : vol.throughputIncludedMBs;
  }

  const perVolume = priceable
    ? tierCost ?? calcMonthlyCost(vol, sizeGiB, effectiveIops, effectiveThroughput, provisionedHours)
    : null;
  const total = perVolume === null ? null : perVolume * volumes;
  return { ...vol, effectiveIops, effectiveThroughput, match, reason, total,
    annual: total === null ? null : total * 12 };
}

export function savingsPercent(before: number, after: number) {
  const difference = before - after;
  // Suppress floating-point noise without rounding real partial-hour differences to cents.
  return before > 0 && Math.abs(difference) > 4 * Number.EPSILON * Math.max(before, after)
    ? difference / before * 100 : 0;
}

export function estimateEbsCosts(sizeGiB: number, targetIops: number, targetMiBs: number,
  volumes: number, provisionedHours: number, transactionsPerHour = 0) {
  const costs = VOLUME_TYPES.map(vol => estimateVolume(vol, sizeGiB, targetIops, targetMiBs,
    provisionedHours, volumes, transactionsPerHour)).sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));
  const cheapest = costs.find(row => row.match === 'eligible');
  const gp3 = costs.find(row => row.key === 'gp3')!;
  const gp2 = costs.find(row => row.key === 'gp2')!;
  let savings = 0;
  if (gp3.match === 'eligible' && gp2.match === 'eligible' &&
      gp3.total !== null && gp2.total !== null && gp2.total > 0) {
    savings = savingsPercent(gp2.total, gp3.total);
  }
  return { costs, cheapest, gp3VsGp2Savings: savings,
    gp3VsGp2AnnualSavings: savings > 0 ? (gp2.total! - gp3.total!) * 12 : 0 };
}
