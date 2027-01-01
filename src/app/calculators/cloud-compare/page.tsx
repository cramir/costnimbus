'use client';

import { useState, useMemo } from 'react';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';

import { INSTANCE_TYPES, RATES, DB_RATES, tierCost, dbCost, cents, rankMonthly } from './pricing';

const FAQ = [
  ['Which cloud provider costs least?', 'Compare the selected list prices and benchmark each VM. CPU sharing, memory, discounts and redundancy can change the result.'],
  ['How does egress pricing work?', 'Each rate applies only to the usage in that tier. The model assumes the full monthly allowance is available and traffic goes to North America.'],
];

const CLOUDS = [
  { id: 'aws'   as const, label: 'AWS',   color: '#FF9900', bg: 'rgba(255,153,0,0.1)',    border: 'rgba(255,153,0,0.3)'   },
  { id: 'azure' as const, label: 'Azure', color: '#00A4EF', bg: 'rgba(0,164,239,0.1)',    border: 'rgba(0,164,239,0.3)'   },
  { id: 'gcp'   as const, label: 'GCP',   color: '#34A853', bg: 'rgba(52,168,83,0.1)',    border: 'rgba(52,168,83,0.3)'   },
] as const;

type CloudId = 'aws' | 'azure' | 'gcp';
type TabId   = 'compute' | 'storage' | 'database' | 'egress';

// ─── Main Component ────────────────────────────────────────────────────────

export default function CloudCompareCalculator() {
  const [activeTab,        setActiveTab]        = useState<TabId>('compute');
  const [instanceTypeIdx,  setInstanceTypeIdx]  = useState(2);
  const [instanceCount,    setInstanceCount]    = useState(5);
  const [computeHrs,       setComputeHrs]       = useState(730);
  const [storageGB,        setStorageGB]        = useState(5000);
  const [egressGB,         setEgressGB]         = useState(500);
  const [dbInstances,      setDbInstances]      = useState(2);
  const [dbStorageGB,      setDbStorageGB]      = useState(500);
  const [dbHrs,            setDbHrs]            = useState(730);

  const inst = INSTANCE_TYPES[instanceTypeIdx];

  const costs = useMemo(() => {
    const compute: Record<CloudId, number> = {
      aws:   inst.aws.hr   * instanceCount * computeHrs,
      azure: inst.azure.hr * instanceCount * computeHrs,
      gcp:   inst.gcp.hr   * instanceCount * computeHrs,
    };

    const storage: Record<CloudId, number> = {
      aws: tierCost(storageGB, RATES.aws.storage),
      azure: tierCost(storageGB, RATES.azure.storage),
      gcp: tierCost(storageGB, RATES.gcp.storage),
    };

    const egress: Record<CloudId, number> = {
      aws: tierCost(egressGB, RATES.aws.egress),
      azure: tierCost(egressGB, RATES.azure.egress),
      gcp: tierCost(egressGB, RATES.gcp.egress),
    };

    const database: Record<CloudId, number> = {
      aws: dbCost('aws', dbInstances, dbHrs, dbStorageGB),
      azure: dbCost('azure', dbInstances, dbHrs, dbStorageGB),
      gcp: dbCost('gcp', dbInstances, dbHrs, dbStorageGB),
    };

    const total: Record<CloudId, number> = {
      aws:   compute.aws   + storage.aws   + egress.aws   + database.aws,
      azure: compute.azure + storage.azure + egress.azure + database.azure,
      gcp:   compute.gcp   + storage.gcp   + egress.gcp   + database.gcp,
    };

    return { compute, storage, egress, database, total };
  }, [inst, instanceCount, computeHrs, storageGB, egressGB, dbInstances, dbStorageGB, dbHrs]);

  const fmt  = (n: number) => `$${(cents(n) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtD = (n: number) => `$${n}`;

  const { winners, minTotal, maxTotal, savings, annualDifference } = rankMonthly(costs.total);
  const lowest = CLOUDS.filter(c => winners.includes(c.id));
  const highlight = lowest.length === 1 ? lowest[0] : {
    color: 'var(--accent-cyan)', bg: 'rgba(0,212,255,0.1)', border: 'rgba(0,212,255,0.3)',
  };

  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'compute',  label: 'Compute',  icon: '⚙️' },
    { id: 'storage',  label: 'Storage',  icon: '🗄️' },
    { id: 'database', label: 'Database', icon: '🔌' },
    { id: 'egress',   label: 'Egress',   icon: '🌐' },
  ];

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "AWS vs Azure vs GCP Cloud Cost Calculator",
          "description": "Estimate monthly AWS, Azure and Google Cloud costs for Linux compute, object storage, managed MySQL and tiered internet transfer in US regions.",
          "url": "https://costnimbus.com/calculators/cloud-compare/",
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
          "mainEntity": FAQ.map(([name, text]) => ({
            "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
          })),
        }) }}
      />
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Calculators', href: '/calculators' }, { label: 'AWS vs Azure vs GCP' }]} />
      </div>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="max-w-4xl mx-auto px-6 pt-4 pb-8 text-center">
        <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-5 py-2 rounded-full calc-badge-cyan">
          Calculator
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-4"
          style={{
            fontFamily: 'var(--font-space-grotesk)',
            background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--accent-cyan) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          AWS vs Azure vs GCP
        </h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Estimate US monthly list prices for Linux compute, object storage, managed MySQL
          and internet transfer. All four tabs contribute to the total.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-8 items-start">

        {/* ── Left: Inputs ───────────────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Tab Bar */}
          <div className="flex gap-2 flex-wrap">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
                style={{
                  background: activeTab === t.id
                    ? 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))'
                    : 'rgba(255,255,255,0.04)',
                  color: activeTab === t.id ? '#0d1117' : 'var(--text-secondary)',
                  border: activeTab === t.id ? 'none' : '1px solid var(--border-subtle)',
                }}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* ── Compute Tab ──────────────────────────────────────────────── */}
          {activeTab === 'compute' && (
            <Panel accent="cyan" title="⚙️ Virtual Machines / Compute">
              <div className="mb-6">
                <label className="text-sm font-semibold block mb-3 calc-text-primary">
                  Instance Size
                </label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {INSTANCE_TYPES.map((it, i) => (
                    <button key={it.id} onClick={() => setInstanceTypeIdx(i)}
                      className="rounded-xl p-3.5 text-left transition-all duration-200"
                      style={{
                        background: instanceTypeIdx === i ? 'rgba(0,212,255,0.08)' : 'rgba(255,255,255,0.02)',
                        border: instanceTypeIdx === i
                          ? '1px solid rgba(0,212,255,0.4)'
                          : '1px solid var(--border-subtle)',
                      }}>
                      <div className="text-xs font-semibold mb-1.5"
                        style={{ color: instanceTypeIdx === i ? 'var(--accent-cyan)' : 'var(--text-primary)' }}>
                        {it.label}
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px] calc-text-muted">
                        <span style={{ color: '#FF9900' }}>AWS ${it.aws.hr}/hr</span>
                        <span style={{ color: '#00A4EF' }}>AZ ${it.azure.hr}/hr</span>
                        <span style={{ color: '#34A853' }}>GCP ${it.gcp.hr}/hr</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <SliderInput
                  label="Number of Instances" unit="instances" value={instanceCount}
                  min={1} max={100} step={1} onChange={setInstanceCount}
                  hint={`${instanceCount}x ${inst.aws.name} on AWS · T and B families burst, E2 micro and medium use shared cores`}
                />
                <SliderInput
                  label="Hours per Month" unit="hrs" value={computeHrs}
                  min={1} max={744} step={1} onChange={setComputeHrs}
                  hint="Use 730 for an average month or 744 for a 31-day month."
                />
              </div>

              <CompareTable
                rows={CLOUDS.map(c => ({
                  label: c.label,
                  color: c.color,
                  cols: [
                    inst[c.id as CloudId].name,
                    `${fmtD(inst[c.id as CloudId].hr)}/hr`,
                    fmt(costs.compute[c.id as CloudId]),
                  ],
                }))}
                headers={['Provider', 'Instance', '$/hr', 'Monthly']}
              />
            </Panel>
          )}

          {/* ── Storage Tab ──────────────────────────────────────────────── */}
          {activeTab === 'storage' && (
            <Panel accent="cyan" title="🗄️ Object Storage (S3 / Azure Blob / GCS)">
              <SliderInput
                label="Storage Amount" unit="GB / GiB" value={storageGB}
                min={100} max={200000} step={100} onChange={setStorageGB}
                hint="S3 Standard · Azure Blob Hot LRS · GCS regional Standard. Enter GB for AWS and Azure, GiB for GCP."
              />

              <div className="mt-6 rounded-xl p-4 space-y-3"
                style={{ background: 'rgba(0,212,255,0.04)', border: '1px solid rgba(0,212,255,0.12)' }}>
                <div className="text-xs font-bold uppercase tracking-[0.15em] mb-2 calc-text-cyan">
                  Average USD per GB-month (GCP per GiB-month)
                </div>
                {CLOUDS.map(c => (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="text-xs font-bold w-12" style={{ color: c.color }}>{c.label}</span>
                    <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${((costs.storage[c.id] / storageGB) / 0.025) * 100}%`,
                          background: c.color,
                          opacity: 0.8,
                        }} />
                    </div>
                    <span className="text-xs font-mono w-20 text-right calc-text-secondary">
                      ${(costs.storage[c.id] / storageGB).toFixed(4)}
                    </span>
                    <span className="text-xs font-bold w-20 text-right calc-text-primary">
                      {fmt(costs.storage[c.id])}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl p-4"
                style={{ background: 'rgba(74,222,128,0.05)', border: '1px solid rgba(74,222,128,0.2)' }}>
                <div className="text-xs font-bold mb-2 calc-text-green">💡 Pro Tip</div>
                <p className="text-xs leading-relaxed calc-text-secondary">
                  AWS and Azure apply a lower marginal rate above 51,200 GB. Redundancy differs by product.
                  Add internet traffic in Egress. Request fees are excluded.
                </p>
              </div>
            </Panel>
          )}

          {/* ── Database Tab ─────────────────────────────────────────────── */}
          {activeTab === 'database' && (
            <Panel accent="purple" title="🔌 Managed Relational Database">
              <p className="text-sm mb-6 calc-text-muted">
                Single-zone MySQL, two virtual CPUs and 8 GiB per instance. AWS uses RDS db.m5.large with gp2,
                Azure uses MySQL Flexible Server General Purpose Dadsv5 and Google uses Cloud SQL Enterprise
                with 8 GiB of memory and SSD. Storage is provisioned for the full month.
              </p>

              <div className="space-y-6">
                <SliderInput
                  label="Database Instances" unit="instances" value={dbInstances}
                  min={1} max={20} step={1} onChange={setDbInstances}
                  hint="Count separate single-zone instances. Price high availability separately."
                  accentColor="var(--accent-purple)"
                />
                <SliderInput
                  label="Storage per Instance" unit="GB / GiB" value={dbStorageGB}
                  min={20} max={10000} step={1} onChange={setDbStorageGB}
                  hint="Provisioned storage in GB (GCP in GiB)"
                  accentColor="var(--accent-purple)"
                />
                <SliderInput
                  label="Hours per Month" unit="hrs" value={dbHrs}
                  min={1} max={744} step={1} onChange={setDbHrs}
                  hint="Use 730 for an average month or 744 for a 31-day month."
                  accentColor="var(--accent-purple)"
                />
              </div>

              <div className="mt-6 rounded-xl overflow-x-auto" style={{ border: '1px solid var(--border-subtle)' }}>
                <div className="grid min-w-[480px] grid-cols-5 text-[10px] font-bold uppercase tracking-[0.1em] px-4 py-3"
                  style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)' }}>
                  <span className="col-span-1">Provider</span>
                  <span className="col-span-2">Service</span>
                  <span className="text-right">Compute</span>
                  <span className="text-right">Storage</span>
                </div>
                {CLOUDS.map(c => {
                  const computePart  = DB_RATES[c.id].computeHr * dbInstances * dbHrs;
                  const storagePart  = DB_RATES[c.id].storageGBMo * dbStorageGB * dbInstances;
                  return (
                    <div key={c.id} className="grid min-w-[480px] grid-cols-5 text-xs px-4 py-3 items-center calc-border-top">
                      <span className="font-bold" style={{ color: c.color }}>{c.label}</span>
                      <span className="col-span-2 text-[11px] calc-text-muted">
                        {DB_RATES[c.id].service}
                      </span>
                      <span className="text-right font-mono calc-text-secondary">{fmt(computePart)}</span>
                      <span className="text-right font-mono calc-text-secondary">{fmt(storagePart)}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          {/* ── Egress Tab ───────────────────────────────────────────────── */}
          {activeTab === 'egress' && (
            <Panel accent="purple" title="🌐 Data Transfer Out (Egress to Internet)">
              <div className="rounded-xl p-4 mb-6"
                style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <div className="text-xs font-bold mb-1 calc-text-red">Internet transfer to North America</div>
                <p className="text-xs leading-relaxed calc-text-secondary">
                  AWS internet transfer, Azure Microsoft Premium Global Network and Google Premium Tier.
                  AWS and Azure include 100 GB. Google includes 1 GiB. Other account traffic can use these allowances.
                </p>
              </div>

              <SliderInput
                label="Monthly Outbound Transfer" unit="GB / GiB" value={egressGB}
                min={0} max={100000} step={1} onChange={setEgressGB}
                hint="GB for AWS and Azure, GiB for Google. Azure counts 1,000 GB per TB."
                accentColor="var(--accent-purple)"
              />

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3">
                {CLOUDS.map(c => (
                  <div key={c.id} className="rounded-xl p-4 text-center"
                    style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    <div className="text-xs font-bold mb-1" style={{ color: c.color }}>{c.label}</div>
                    <div className="text-lg font-extrabold mb-1 calc-heading-primary">
                      {fmt(costs.egress[c.id])}
                    </div>
                    <div className="text-[10px] calc-text-muted">
                      USD per {c.id === 'gcp' ? 'GiB' : 'GB'}
                      {RATES[c.id].egress.filter(([start]) => start <= 100000).map(([start, price]) => (
                        <div key={start}>After {start.toLocaleString('en-US')} · ${price}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl p-4"
                style={{ background: 'rgba(74,222,128,0.05)', border: '1px solid rgba(74,222,128,0.2)' }}>
                <div className="text-xs font-bold mb-2 calc-text-green">Compare storage options</div>
                <p className="text-xs leading-relaxed calc-text-secondary">
                  Check storage, request and transfer charges together. See the{' '}
                  <a href="/calculators/storage" className="underline calc-text-cyan">
                    Storage Calculator
                  </a>{' '}
                  for the comparison.
                </p>
              </div>
            </Panel>
          )}

          {/* ── Insight Cards ────────────────────────────────────────────── */}
          <InsightCards />
        </div>

        {/* ── Right: Results (sticky) ────────────────────────────────────── */}
        <div className="space-y-6 lg:sticky lg:top-28" aria-live="polite" role="region" aria-label="Calculation results">

          {/* Winner Banner */}
          <div className="rounded-2xl p-8 text-center relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${highlight.bg} 0%, rgba(168,85,247,0.08) 100%)`,
              border: `1px solid ${highlight.border}`,
            }}>
            <div className="absolute -top-12 -right-12 w-28 h-28 rounded-full opacity-20 blur-3xl"
              style={{ background: highlight.color }} />
            <div className="text-xs font-bold uppercase tracking-[0.2em] mb-2 calc-text-muted">
              Lowest modeled monthly cost{lowest.length > 1 && ' · Tie'}
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mb-1"
              style={{ fontFamily: 'var(--font-space-grotesk)', color: highlight.color }}>
              {lowest.map(c => c.label).join(' · ')}
            </div>
            <div className="text-2xl font-bold mb-1 calc-text-primary">
              {fmt(minTotal)}<span className="text-sm font-normal ml-1 calc-text-muted">/mo</span>
            </div>
            <div className="text-sm calc-text-green">
              {fmt(savings)}/mo below highest estimate
            </div>
            <div className="text-xs mt-2 calc-text-muted">
              {fmt(annualDifference)} annual difference at constant usage
            </div>
          </div>

          {/* Total Cost Bars */}
          <div className="rounded-2xl p-6 calc-panel">
            <div className="text-xs font-bold uppercase tracking-[0.2em] mb-5 calc-text-muted">
              Total Monthly Cost
            </div>
            <div className="space-y-4">
              {CLOUDS.map(c => {
                const total = cents(costs.total[c.id]) / 100;
                const pct   = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
                const isMin = winners.includes(c.id);
                return (
                  <div key={c.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold" style={{ color: c.color }}>{c.label}</span>
                        {isMin && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                            style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.3)' }}>
                            {lowest.length > 1 ? 'TIED LOWEST' : 'LOWEST'}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-bold calc-heading-primary">
                        {fmt(total)}
                      </span>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: c.color, opacity: isMin ? 1 : 0.55 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="rounded-2xl overflow-hidden calc-panel">
            <div className="px-6 py-4 calc-border-row">
              <div className="text-xs font-bold uppercase tracking-[0.2em] calc-text-muted">
                Cost Breakdown by Category
              </div>
            </div>
            {(['compute', 'storage', 'database', 'egress'] as const).map(cat => {
              const catCosts = costs[cat];
              const maxCat   = Math.max(catCosts.aws, catCosts.azure, catCosts.gcp);
              return (
                <div key={cat} className="px-6 py-4 calc-border-row">
                  <div className="text-[11px] font-bold uppercase tracking-[0.15em] mb-3 capitalize calc-text-secondary">
                    {cat === 'compute' ? '⚙️' : cat === 'storage' ? '🗄️' : cat === 'database' ? '🔌' : '🌐'} {cat}
                  </div>
                  <div className="space-y-1.5">
                    {CLOUDS.map(c => {
                      const val = catCosts[c.id];
                      const barPct = maxCat > 0 ? (val / maxCat) * 100 : 0;
                      return (
                        <div key={c.id} className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold w-10" style={{ color: c.color }}>{c.label}</span>
                          <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)' }}>
                            <div className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${barPct}%`, background: c.color, opacity: 0.7 }} />
                          </div>
                          <span className="text-[11px] font-mono w-20 text-right calc-text-secondary">
                            {fmt(val)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {/* Annual Totals */}
            <div className="px-6 py-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.15em] mb-3 calc-text-muted">
                📅 Annual Projection
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3">
                {CLOUDS.map(c => (
                  <div key={c.id} className="rounded-xl p-3 text-center"
                    style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    <div className="text-[10px] font-bold mb-1" style={{ color: c.color }}>{c.label}</div>
                    <div className="text-sm font-extrabold break-words calc-text-primary">
                      {fmt(costs.total[c.id] * 12)}
                    </div>
                    <div className="text-[10px] calc-text-muted">/year</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Newsletter CTA */}
          <NewsletterCTA />
        </div>
      </div>

      {/* ── Pricing Notes ─────────────────────────────────────────────────── */}
      <section className="max-w-4xl mx-auto px-6 mt-16">
        <div className="rounded-2xl p-6 calc-panel">
          <div className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
            Pricing Methodology &amp; Notes
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 text-xs leading-relaxed calc-text-secondary">
            <div>
              <strong className="calc-text-primary">Region:</strong> us-east-1 (AWS) · East US (Azure) · us-east1 (GCP).
              USD list prices checked January 1, 2027.
            </div>
            <div>
              Linux on-demand rates exclude discounts, free trial credits, taxes, boot disks, backups, HA and I/O.
              VM shapes and redundancy differ. Benchmark before choosing a provider.
            </div>
            <div>
              Each input uses the same number of billing units for each provider, GB on AWS and Azure and GiB on Google.
              These units can represent different byte counts.
            </div>
            <div>
              Check current transfer rates at <a className="underline" href="https://aws.amazon.com/ec2/pricing/on-demand/">AWS</a>,{' '}
              <a className="underline" href="https://azure.microsoft.com/en-us/pricing/details/bandwidth/">Azure</a> and{' '}
              <a className="underline" href="https://cloud.google.com/vpc/network-pricing">Google Cloud</a>.
            </div>
            {FAQ.map(([question, answer]) => (
              <details key={question}>
                <summary className="cursor-pointer font-bold">{question}</summary>
                <p className="mt-2">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── Reusable Sub-components ─────────────────────────────────────────────── */

function Panel({ accent, title, children }: { accent: 'cyan' | 'purple'; title: string; children: React.ReactNode }) {
  const gradFrom = accent === 'cyan'   ? 'rgba(0,212,255,0.3)'   : 'rgba(168,85,247,0.3)';
  const gradTo   = accent === 'cyan'   ? 'rgba(168,85,247,0.3)'  : 'rgba(0,212,255,0.3)';
  const color    = accent === 'cyan'   ? 'var(--accent-cyan)'     : 'var(--accent-purple)';
  return (
    <div className="rounded-2xl p-[1px]" style={{ background: `linear-gradient(135deg, ${gradFrom}, ${gradTo})` }}>
      <div className="rounded-2xl p-8 calc-bg-card">
        <div className="text-xs font-bold uppercase tracking-[0.2em] mb-6" style={{ color }}>{title}</div>
        {children}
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
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-semibold calc-text-primary">{label}</label>
        <span className="text-sm font-bold font-mono px-3 py-1 rounded-lg"
          style={{ background: 'rgba(0,212,255,0.08)', color: accentColor, border: '1px solid rgba(0,212,255,0.15)' }}>
          {value.toLocaleString('en-US')} {unit}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer"
        aria-label={label}
        style={{
          background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${pct}%, rgba(255,255,255,0.1) ${pct}%, rgba(255,255,255,0.1) 100%)`,
          accentColor,
        }}
      />
      {hint && <div className="text-xs mt-2 calc-text-muted">{hint}</div>}
    </div>
  );
}

function CompareTable({ rows, headers }: {
  rows: { label: string; color: string; cols: string[] }[];
  headers: string[];
}) {
  const cols = headers.length;
  const gridStyle = { gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` };
  return (
    <div className="mt-6 rounded-xl overflow-x-auto" style={{ border: '1px solid var(--border-subtle)' }}>
      <div className="grid text-[10px] font-bold uppercase tracking-[0.1em] px-4 py-3"
        style={{ minWidth: 500, ...gridStyle, background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)' }}>
        {headers.map(h => <span key={h}>{h}</span>)}
      </div>
      {rows.map(r => (
        <div key={r.label} className="grid text-xs px-4 py-3 items-center"
          style={{ minWidth: 500, ...gridStyle, borderTop: '1px solid var(--border-subtle)' }}>
          <span className="font-bold" style={{ color: r.color }}>{r.label}</span>
          {r.cols.map((col, i) => (
            <span key={i} className={i === r.cols.length - 1 ? 'font-mono font-bold' : 'font-mono'}
              style={{ color: i === r.cols.length - 1 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
              {col}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function InsightCards() {
  const tips = [
    {
      icon: '💡',
      title: 'Check utilization',
      body: 'A commitment can help with steady usage. Compare the full term with your actual running hours.',
    },
    {
      icon: '🌍',
      title: 'Check the destination',
      body: 'Internet transfers to other continents can use different rates. Account for the mix of destinations in your traffic.',
    },
    {
      icon: '🔄',
      title: 'Budget for migration',
      body: 'Compare the monthly difference with one-time migration expenses and ongoing support costs.',
    },
  ];

  return (
    <div className="grid md:grid-cols-3 gap-5">
      {tips.map(t => (
        <div key={t.title} className="rounded-2xl p-6 calc-panel">
          <div className="text-3xl mb-3">{t.icon}</div>
          <h3 className="font-bold text-sm mb-2 calc-heading-primary">
            {t.title}
          </h3>
          <p className="text-xs leading-relaxed calc-text-secondary">{t.body}</p>
        </div>
      ))}
    </div>
  );
}

function NewsletterCTA() {
  return (
    <NewsletterCard
      headline="Get cloud cost tactics in your inbox"
      description="Real saves. No vendor fluff. Engineers only."
    />
  );
}
