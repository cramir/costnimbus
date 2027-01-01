// Monthly pay-as-you-go USD, January 2027. Tier starts are cumulative.
const RATES = {
  cloudFront: {
    egress: [[0, 0.085], [10_240, 0.08], [51_200, 0.06], [153_600, 0.04],
      [512_000, 0.03], [1_048_576, 0.025], [5_242_880, 0.02]],
    httpsPer10k: { US: 0.01, EU: 0.012 },
    freeGB: 1024, freeRequests: 10_000_000,
  },
  frontDoor: {
    base: 35,
    egress: [[0, 0.0825], [10_000, 0.065002], [50_000, 0.056001], [150_000, 0.014083],
      [500_000, 0.00693], [1_000_000, 0.005742], [5_000_000, 0.005404]],
    requestsPer10k: [[0, 0.009], [25_000, 0.0081], [100_000, 0.00729], [500_000, 0.006561]],
  },
  cloudflare: { monthly: 25, annual: 20 },
  fastly: {
    egress: [[0, 0], [100, 0.12], [10_000, 0.08]],
    requestsPer10k: [[0, 0], [100, 0.01], [10_000, 0.0095]],
    maxGB: 20_000, maxRequests: 200_000_000,
  },
  bunny: { perGB: 0.01, minimum: 1 },
  keyCDN: { egress: [[0, 0.04], [10_000, 0.03], [50_000, 0.02], [100_000, 0.01]], minimum: 4 },
} as const;

export type Scenario = {
  gb: number; requests: number; region: 'US' | 'EU'; cloudFrontFree: boolean;
  proBilling: 'monthly' | 'annual'; proEligible: boolean; fastlyQuote: number | null;
};

export const DEFAULTS: Scenario = {
  gb: 10_000, requests: 1_000_000_000, region: 'US', cloudFrontFree: true,
  proBilling: 'monthly', proEligible: false, fastlyQuote: null,
};

export const PRESETS = [
  { label: 'Starter', gb: 100, requests: 1_000_000 },
  { label: 'Startup', gb: 10_000, requests: 500_000_000 },
  { label: 'Mid-size', gb: 100_000, requests: 5_000_000_000 },
  { label: 'Enterprise', gb: 1_000_000, requests: 50_000_000_000 },
];

function tiered(units: number, tiers: readonly (readonly [number, number])[]) {
  return tiers.reduce((sum, [start, price], i) =>
    sum + Math.max(0, Math.min(units, tiers[i+1]?.[0] ?? Infinity) - start) * price, 0);
}

export const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);

function cloudFront(s: Scenario) {
  const rate = RATES.cloudFront;
  const gb = Math.max(0, s.gb - (s.cloudFrontFree ? rate.freeGB : 0));
  const requests = Math.max(0, s.requests - (s.cloudFrontFree ? rate.freeRequests : 0));
  return {
    bandwidth: tiered(gb, rate.egress),
    request: requests / 10_000 * rate.httpsPer10k[s.region],
  };
}

// Find the first whole GB where CloudFront is more expensive at displayed precision.
function crossover(s: Scenario, pro: number) {
  let lo = 1, hi = 1_000_001;
  while (lo < hi) {
    const gb = Math.floor((lo + hi) / 2);
    const { bandwidth, request } = cloudFront({ ...s, gb });
    if (cents(bandwidth + request) > cents(pro)) hi = gb;
    else lo = gb + 1;
  }
  return lo <= 1_000_000 ? lo : null;
}

export function calculate(s: Scenario) {
  const { gb, requests } = s;
  const { frontDoor, fastly, bunny, keyCDN, cloudflare } = RATES;
  const cf = cloudFront(s);
  const base = cloudflare[s.proBilling];
  const needsQuote = gb > fastly.maxGB || requests > fastly.maxRequests;
  const quote = s.fastlyQuote;
  const hasQuote = quote !== null && Number.isFinite(quote) && quote >= 0.01 && quote <= 1e9
    && Math.abs(cents(quote)/100 - quote) < 1e-8;

  function row(id: string, name: string, color: string, bandwidth: number,
    request: number, fee: number, note: string, excluded = false) {
    return { id, name, color, bandwidth, request, fee, note,
      monthly: excluded ? null : bandwidth + request + fee };
  }
  function minimum(cost: number, min: number) { return Math.max(0, min - cost); }

  const bunnyCost = gb * bunny.perGB;
  const keyCost = tiered(gb, keyCDN.egress);
  const providers = [
    row('cloudfront', 'AWS CloudFront', '#FF9900', cf.bandwidth, cf.request, 0,
      s.cloudFrontFree ? 'Includes the monthly account grant.' : 'Account grant already consumed.'),
    row('frontDoor', 'Azure Front Door Standard', '#0078D4', tiered(gb, frontDoor.egress),
      tiered(requests / 10_000, frontDoor.requestsPer10k), frontDoor.base,
      'Includes the full monthly base fee. HTTPS delivery to clients only.'),
    row('cloudflare', 'Cloudflare Pro', '#F6821F', 0, 0, base,
      s.proEligible ? 'Plan fee only, assuming eligible traffic and no add-ons.'
        : 'Confirm that the plan covers this traffic before comparing its base price.', !s.proEligible),
    needsQuote
      ? row('fastly', 'Fastly', '#FF282D', 0, 0, hasQuote ? quote : 0,
        hasQuote ? 'Uses your all-in quote.' : 'Beyond the public bands. Enter a monthly quote.', !hasQuote)
      : row('fastly', 'Fastly', '#FF282D', tiered(gb, fastly.egress),
        tiered(requests / 10_000, fastly.requestsPer10k), 0,
        'Full Site Delivery, including free usage. Excludes negotiated minimums.'),
    row('bunny', 'BunnyCDN Standard', '#FF8C00', bunnyCost, 0, minimum(bunnyCost, bunny.minimum),
      'Regional Standard network at $0.01/GB, subject to a $1 minimum.'),
    row('keycdn', 'KeyCDN', '#1B9CE2', keyCost, 0, minimum(keyCost, keyCDN.minimum),
      'Volume tiers with a $4 account minimum. Assumes this is the only usage.'),
  ].sort((a,b) => (a.monthly ?? Infinity) - (b.monthly ?? Infinity));
  const priced = providers.flatMap(p => p.monthly === null ? [] : [p.monthly]);
  const lowest = Math.min(...priced);
  const winners = providers.filter(p => p.monthly !== null && cents(p.monthly) === cents(lowest));
  return { providers, winners, lowest, highest: Math.max(...priced), needsQuote, base,
    cloudFrontTotal: cf.bandwidth + cf.request, breakEvenGB: s.proEligible ? crossover(s, base) : null };
}
