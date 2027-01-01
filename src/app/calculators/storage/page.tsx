'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';

import { BACKBLAZE_B2_STORAGE_RATE, backblazeB2Cost, defaultR2Rate, formatMonthlyUsd, R2_STANDARD_RATES, r2StandardCost, s3Estimate, type R2Rate } from './pricing';

const noSubscription = () => () => {};
const initialR2Rate = (): R2Rate => 'earlier';
const currentR2Rate = () => defaultR2Rate(new Date());

function estimateStorageCosts(storageGB: number, egressGB: number, gets: number, puts: number, r2Rate: R2Rate) {
  return [
    { name: 'AWS S3', color: '#FF9900', logo: '☁️', storagePerGB: 0.023, egressPerGB: 0.09,
      freeTier: '100 GiB egress', notes: 'S3 Standard (N. Virginia). Decimal GB inputs convert to GiB for AWS billing. Assumes no other use of the shared AWS egress allowance or paid tiers.',
      costs: s3Estimate(storageGB, gets, puts, egressGB) },
    { name: 'Cloudflare R2', color: '#F38020', logo: '🔶', storagePerGB: R2_STANDARD_RATES[r2Rate], egressPerGB: 0,
      freeTier: '10 GB-month', notes: 'Standard includes 1M Class A writes, 10M Class B reads and free egress.',
      costs: r2StandardCost(r2Rate, storageGB, gets, puts) },
    { name: 'Backblaze B2', color: '#E84045', logo: '🔴', storagePerGB: BACKBLAZE_B2_STORAGE_RATE, egressPerGB: 0.01,
      freeTier: '10 GB storage', notes: 'Direct egress is free up to 3× average storage. Standard GET and PUT requests are free.',
      costs: backblazeB2Cost(storageGB, egressGB) },
  ];
}

export default function StorageCalculator() {
  const [storageGB, setStorageGB] = useState(1000);
  const [egressGB, setEgressGB] = useState(500);
  const [getReqs, setGetReqs] = useState(1000000);
  const [putReqs, setPutReqs] = useState(100000);

  const [selectedR2Rate, setSelectedR2Rate] = useState<R2Rate | null>(null);
  const defaultRate = useSyncExternalStore(noSubscription, currentR2Rate, initialR2Rate);
  const r2Rate = selectedR2Rate ?? defaultRate;
  const results = useMemo(() => estimateStorageCosts(storageGB, egressGB, getReqs, putReqs, r2Rate),
    [storageGB, egressGB, getReqs, putReqs, r2Rate]
  );

  const cheapest = results.reduce((a, b) => a.costs.total < b.costs.total ? a : b);
  const mostExpensive = results.reduce((a, b) => a.costs.total > b.costs.total ? a : b);
  const { total: s3Cost, egressCost: s3Egress } = results[0].costs;

  const fmt = formatMonthlyUsd;
  const fmtK = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : fmt(n);

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "S3 vs R2 vs Backblaze B2 Storage Calculator",
          "description": "Estimate full-month storage, requests, and egress costs across AWS S3, Cloudflare R2 Standard, and Backblaze B2.",
          "url": "https://costnimbus.com/calculators/storage",
          "applicationCategory": "FinanceApplication",
          "operatingSystem": "Web",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "creator": {
            "@type": "Organization",
            "name": "Cost Nimbus",
            "url": "https://costnimbus.com"
          }
        }) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Is Cloudflare R2 really free for egress?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "R2 does not charge for egress bandwidth. Standard storage and operations can still incur charges above the free allowances."
              }
            },
            {
              "@type": "Question",
              "name": "When should I choose S3 over R2 or Backblaze B2?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Choose S3 when you need deep AWS ecosystem integration (Lambda triggers, Athena queries, CloudFront origin), compliance certifications, or advanced features like S3 Intelligent-Tiering and Glacier."
              }
            }
          ]
        }) }}
      />
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Calculators', href: '/calculators' }, { label: 'Storage: S3 vs R2 vs Backblaze' }]} />
      </div>
      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 pt-4 pb-8 text-center">
        <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-5 py-2 rounded-full calc-badge-purple">
          Calculator
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-4"
          style={{
            fontFamily: 'var(--font-space-grotesk)',
            background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--accent-purple) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          S3 vs R2 vs Backblaze B2
        </h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Estimate full-month costs for steady storage, standard reads and writes, and direct internet egress. Allowances are assumed unused by other workloads.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-8 items-start">
        {/* Left: Inputs */}
        <div className="space-y-6 lg:sticky lg:top-28">
          <div className="rounded-2xl p-[1px] calc-gradient-bar">
            <div className="rounded-2xl p-8 calc-bg-card">
              <div className="text-xs font-bold uppercase tracking-[0.2em] mb-6 calc-text-purple">
                Your Workload
              </div>
              <div className="space-y-6">
                <SliderInput label="Storage" unit="GB" value={storageGB} min={0} max={100000} step={100}
                  onChange={setStorageGB} hint="Average storage over a full billing month" />
                <SliderInput label="Monthly Egress" unit="GB" value={egressGB} min={0} max={50000} step={100}
                  onChange={setEgressGB} hint="Data downloaded by users/apps" accentColor="var(--accent-purple)" />
                <SliderInput label="GET Requests" unit="" value={getReqs} min={0} max={100000000} step={100000}
                  onChange={setGetReqs} hint={`${(getReqs / 1000000).toFixed(1)}M reads/month`} />
                <SliderInput label="PUT Requests" unit="" value={putReqs} min={0} max={10000000} step={10000}
                  onChange={setPutReqs} hint={`${(putReqs / 1000).toFixed(0)}K writes/month`} accentColor="var(--accent-purple)" />
                <div>
                  <label htmlFor="r2-rate" className="block text-sm font-semibold calc-text-primary">R2 Standard rate</label>
                  <select id="r2-rate" value={r2Rate} onChange={(e) => setSelectedR2Rate(e.target.value === 'updated' ? 'updated' : 'earlier')}
                    className="mt-2 w-full rounded-md border p-2 text-sm calc-bg-card calc-text-primary">
                    <option value="earlier">$0.015 / GB-month</option>
                    <option value="updated">$0.0185 / GB-month</option>
                  </select>
                  <p className="mt-2 text-xs calc-text-muted">
                    The new rate starts January 1, 2027 for new or restarted pay-as-you-go subscriptions, and March 15, 2027 for existing ones.
                    Contracts change at renewal. Estimates use one rate for the whole month, not a prorated invoice.{' '}
                    <a href="https://developers.cloudflare.com/changelog/post/2026-12-08-r2-pricing-update/" className="underline">Rate announcement</a>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Winner Card */}
          {cheapest && (
            <div className="rounded-2xl p-6 relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(74,222,128,0.06) 0%, rgba(74,222,128,0.02) 100%)',
                border: '1px solid rgba(74,222,128,0.2)',
              }}>
              <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-20 blur-3xl" style={{ background: '#4ade80' }} />
              <div className="relative">
                <div className="text-xs font-bold uppercase tracking-[0.2em] mb-2 calc-text-green">🏆 Best Value</div>
                <div className="text-2xl font-extrabold mb-1" style={{ fontFamily: 'var(--font-space-grotesk)', color: cheapest.color }}>
                  {cheapest.name}
                </div>
                <div className="text-3xl font-bold mb-2 calc-text-green">
                  {fmtK(cheapest.costs.total)}<span className="text-sm font-normal text-gray-400">/mo</span>
                </div>
                {cheapest.name !== 'AWS S3' && (
                  <div className="text-sm calc-text-secondary">
                    Saves {fmtK(s3Cost - cheapest.costs.total)}/mo vs S3
                    <span className="ml-2 font-bold calc-text-green">
                      ({s3Cost > 0 ? ((1 - cheapest.costs.total / s3Cost) * 100).toFixed(0) : 0}% off)
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Key Insight */}
          <div className="rounded-2xl p-6 calc-panel">
            <div className="text-xs font-bold uppercase tracking-[0.2em] mb-3 calc-text-muted">Egress Impact</div>
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="calc-text-secondary">S3 egress cost</span>
                <span className="font-bold" style={{ color: '#ef4444' }}>{fmtK(s3Egress)}</span>
              </div>
              <div className="flex justify-between">
                <span className="calc-text-secondary">R2 egress cost</span>
                <span className="font-bold calc-text-green">$0.00</span>
              </div>
              <div className="h-px my-2" style={{ background: 'var(--border-subtle)' }} />
              <div className="flex justify-between">
                <span className="calc-text-secondary">Egress savings with R2</span>
                <span className="font-bold calc-text-cyan">{fmtK(s3Egress)}/mo</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Results */}
        <div className="space-y-6" aria-live="polite" role="region" aria-label="Calculation results">
          {/* Cost Cards */}
          <div className="grid gap-4">
            {results.map((r) => {
              const isWinner = r.name === cheapest.name;
              const isMost = r.name === mostExpensive.name;
              return (
                <div key={r.name}
                  className="rounded-2xl p-[1px] transition-all duration-300"
                  style={{
                    background: isWinner
                      ? 'linear-gradient(135deg, #4ade80, var(--accent-cyan))'
                      : isMost
                        ? 'linear-gradient(135deg, rgba(239,68,68,0.4), rgba(239,68,68,0.1))'
                        : 'var(--border-subtle)',
                  }}>
                  <div className="rounded-2xl p-6 calc-bg-card">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{r.logo}</span>
                        <div>
                          <div className="font-bold text-lg" style={{ fontFamily: 'var(--font-space-grotesk)', color: r.color }}>
                            {r.name}
                          </div>
                          <div className="text-xs calc-text-muted">{r.notes}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-extrabold" style={{
                          fontFamily: 'var(--font-space-grotesk)',
                          color: isWinner ? '#4ade80' : isMost ? '#ef4444' : 'var(--text-primary)',
                        }}>
                          {fmtK(r.costs.total)}
                        </div>
                        <div className="text-xs calc-text-muted">/month</div>
                        {isWinner && r.name !== 'AWS S3' && (
                          <div className="text-xs font-bold mt-1 calc-text-green">
                            🏆 Best value
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cost breakdown bar */}
                    <div className="space-y-2">
                      <CostRow label="Storage" value={r.costs.storageCost} total={r.costs.total} color="#60a5fa" fmt={fmt} />
                      <CostRow label="Egress" value={r.costs.egressCost} total={r.costs.total} color="#f87171"
                        badge={r.egressPerGB === 0 ? 'FREE' : undefined} fmt={fmt} />
                      <CostRow label="GET requests" value={r.costs.getCost} total={r.costs.total} color="#a78bfa" fmt={fmt} />
                      <CostRow label="PUT requests" value={r.costs.putCost} total={r.costs.total} color="#34d399" fmt={fmt} />
                    </div>

                    {/* Pricing reference */}
                    <div className="mt-4 pt-4 grid grid-cols-1 min-[360px]:grid-cols-3 gap-3 text-center calc-border-top">
                      <PriceTag label={r.name === 'AWS S3' ? 'Storage (first tier)' : 'Storage'} value={`$${r.storagePerGB}/${r.name === 'AWS S3' ? 'GiB' : 'GB'}`} />
                      <PriceTag label={r.name === 'AWS S3' ? 'Egress (first paid tier)' : 'Egress'} value={r.egressPerGB === 0 ? 'FREE' : `$${r.egressPerGB}/${r.name === 'AWS S3' ? 'GiB' : 'GB'}`}
                        highlight={r.egressPerGB === 0} />
                      <PriceTag label="Free tier" value={r.freeTier} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparison Table */}
          <div className="rounded-2xl overflow-hidden calc-panel">
            <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0,212,255,0.03)' }}>
              <div className="text-xs font-bold uppercase tracking-[0.2em] calc-text-muted">
                Monthly Cost at Different Scales
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="calc-border-row">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider calc-text-muted">Scale</th>
                    {results.map(p => (
                      <th key={p.name} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: p.color }}>{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: '100GB storage, 50GB egress', gb: 100, eg: 50, gets: 100000, puts: 10000 },
                    { label: '1TB storage, 500GB egress', gb: 1000, eg: 500, gets: 1000000, puts: 100000 },
                    { label: '10TB storage, 5TB egress', gb: 10000, eg: 5000, gets: 10000000, puts: 1000000 },
                    { label: '100TB storage, 20TB egress', gb: 100000, eg: 20000, gets: 50000000, puts: 5000000 },
                  ].map(({ label, gb, eg, gets, puts }) => {
                    const rowCosts = estimateStorageCosts(gb, eg, gets, puts, r2Rate).map(p => p.costs);
                    const minCost = Math.min(...rowCosts.map(c => c.total));
                    return (
                      <tr key={label} className="calc-border-row">
                        <td className="px-4 py-3 text-xs calc-text-secondary">{label}</td>
                        {rowCosts.map((c, i) => (
                          <td key={i} className="px-4 py-3 text-right font-semibold text-xs"
                            style={{ color: c.total === minCost ? '#4ade80' : 'var(--text-primary)' }}>
                            {fmtK(c.total)}
                            {c.total === minCost && ' 🏆'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* When to use each */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
            {[
              {
                name: 'Use S3 when…',
                color: '#FF9900',
                points: ['Already deep in AWS ecosystem', 'Need Lambda integration', 'S3 features (versioning, lifecycle, replication)', 'Internal traffic (no egress)'],
              },
              {
                name: 'Use R2 when…',
                color: '#F38020',
                points: ['High egress workloads', 'Public media / CDN origin', 'Cost is the #1 concern', 'Cloudflare Workers integration'],
              },
              {
                name: 'Use B2 when…',
                color: '#E84045',
                points: ['Low storage rates', 'Paired with Cloudflare (free egress)', 'Cold/archival data', 'Backups and disaster recovery'],
              },
            ].map(({ name, color, points }) => (
              <div key={name} className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: `1px solid ${color}30` }}>
                <div className="font-bold text-sm mb-3" style={{ color }}>{name}</div>
                <ul className="space-y-2">
                  {points.map(p => (
                    <li key={p} className="text-xs flex items-start gap-2 calc-text-secondary">
                      <span style={{ color }}>✓</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <NewsletterCTA />
        </div>
      </div>
    </div>
  );
}

function SliderInput({
  label, unit, value, min, max, step, onChange, hint, accentColor = 'var(--accent-cyan)',
}: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; hint?: string; accentColor?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-semibold calc-text-primary">{label}</label>
        <span className="text-sm font-bold font-mono px-3 py-1 rounded-lg"
          style={{ background: 'rgba(168,85,247,0.08)', color: accentColor, border: '1px solid rgba(168,85,247,0.15)' }}>
          {value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value} {unit}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer"
        aria-label={label}
        style={{ accentColor }}
      />
      {hint && <div className="text-xs mt-2 calc-text-muted">{hint}</div>}
    </div>
  );
}

function CostRow({ label, value, total, color, badge, fmt }: {
  label: string; value: number; total: number; color: string; badge?: string; fmt: (n: number) => string;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-20 shrink-0 calc-text-muted">{label}</span>
      <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="w-16 text-right font-medium" style={{ color: badge === 'FREE' ? '#4ade80' : 'var(--text-secondary)' }}>
        {badge === 'FREE' ? 'FREE' : fmt(value)}
      </span>
    </div>
  );
}

function PriceTag({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-1 calc-text-muted">{label}</div>
      <div className="text-xs font-semibold" style={{ color: highlight ? '#4ade80' : 'var(--text-secondary)' }}>{value}</div>
    </div>
  );
}

function NewsletterCTA() {
  return (
    <NewsletterCard
      size="md"
      headline="Cloud storage cost tips in your inbox"
      description="Real savings tactics from engineers — storage migration strategies, pricing breakdowns, and optimization tips."
    />
  );
}
