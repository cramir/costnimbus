'use client';

import { useState } from 'react';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { calculate, CARE_RATE, DEFAULTS, ELASTIC_MODES, RATES, SENTINEL_MODES, validQuote } from './pricing';
import type { Estimate, Scenario } from './pricing';

const fmt = (n: number) => n > 0 && n < 1
  ? (n < 0.01 ? '<$0.01' : `$${n.toFixed(2)}`)
  : `$${Math.round(n).toLocaleString('en-US')}`;
const shortUSD = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1,
});
const fmtK = (n: number) => n >= 1000 ? shortUSD.format(n) : fmt(n);

function PlanPicker<K extends string>({ label, names, options, value, onChange }: {
  label: string; names: Record<K, string>; options: Record<K, Estimate | null>;
  value: K; onChange: (value: K) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-bold calc-text-primary mb-2">{label}</legend>
      <div className="space-y-1">
        {(Object.keys(names) as K[]).map(key => {
          const price = options[key];
          return (
            <label key={key} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-2 rounded-lg border cursor-pointer text-sm"
              style={{ background: value === key ? 'rgba(168,85,247,0.10)' : 'transparent',
                borderColor: value === key ? 'var(--accent-purple)' : 'transparent' }}>
              <input type="radio" name={label} value={key} checked={value === key}
                aria-label={names[key]} onChange={() => onChange(key)} className="accent-purple-500" />
              <span className="calc-text-primary">{names[key]}</span>
              <span className="ml-auto text-xs font-semibold tabular-nums calc-text-secondary">
                {price ? (key === 'essentials' || key === 'complete' ? 'From ' : '') + fmt(price.total) : 'Enter quote'}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Quote({label, amount, onChange}: {
  label: string; amount: number | null; onChange: (n: number | null) => void;
}) {
  return <label className="block text-sm font-semibold calc-text-primary">
    {label}
    <input type="number" inputMode="decimal" min="0.01" max="1000000000" step="0.01"
      placeholder="Enter USD" defaultValue={amount ?? ''} className="mt-2 w-full rounded-lg p-3 calc-panel invalid:text-red-500"
      onChange={e => onChange(e.currentTarget.validity.valid && validQuote(e.currentTarget.valueAsNumber)
        ? e.currentTarget.valueAsNumber : null)} />
  </label>;
}

export default function SIEMCalculator() {
  const [input, setInput] = useState<Scenario>(DEFAULTS);
  const [showHidden, setShowHidden] = useState<string | null>(null);
  const { gb, days, hosts, sentinelMode, elasticMode, managedHours } = input;
  function change(next: Partial<Scenario>) {
    setInput(prev => {
      const updated = {...prev, ...next};
      // A hosted quote is for the specified workload only.
      if (updated.gb !== prev.gb || updated.days !== prev.days || updated.hosts !== prev.hosts) updated.hostedQuote = null;
      return updated;
    });
  }

  const { costs, winners, lowest, sentinelOptions, elasticOptions, nodes, hot, cold } = calculate(input);
  const { elastic, sentinel } = RATES;
  const quoted = elasticMode === 'hosted' || elasticMode === 'perHost';
  const floor = elasticMode === 'essentials' || elasticMode === 'complete';
  const difference = sentinelOptions.commitment.total - sentinelOptions.payg.total;
  const splunkCost = costs.splunk.total;
  const listedVolume = [50, 75, 100, 150].includes(gb);
  const platformNames = {
    splunk: 'Splunk Cloud + Enterprise Security Essentials', sentinel: 'Microsoft Sentinel',
    elastic: 'Elastic Security', wazuh: 'Wazuh (Open Source)',
  };
  const results = [
    {
      id: 'splunk', color: '#65A637', tagline: '90 days of searchable storage',
      strengths: ['SPL query language', 'Managed platform', 'ES Essentials'],
      hiddenCosts: ['Professional services', 'Additional retention', 'Training and certification', 'Premium support contracts'],
    },
    {
      id: 'sentinel', color: '#00A4EF', tagline: SENTINEL_MODES[sentinelMode] + ' · East US',
      strengths: ['Azure integration', 'KQL query language', 'Managed analytics'],
      hiddenCosts: ['Data connectors', 'Automation and Logic Apps', 'Other Azure services'],
    },
    {
      id: 'elastic', color: '#FEC514', tagline: ELASTIC_MODES[elasticMode],
      strengths: ['Full-text search', 'Elastic integrations'],
      hiddenCosts: elasticMode === 'basic' ? ['Extra replicas and redundancy', 'Snapshot requests and network transfer', 'Upgrades and tuning']
        : ['Data transfer', 'Optional protection and AI features', 'Region and support premiums'],
    },
    {
      id: 'wazuh', color: '#3EADCF', tagline: 'Self-managed · fixed infrastructure assumption',
      strengths: ['Open source', 'Host-based monitoring'],
      hiddenCosts: ['Additional infrastructure at scale', 'High availability', 'Index tuning', 'Custom rules'],
    },
  ] as const;

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "SIEM Total Cost of Ownership Calculator",
          "description": "Estimate monthly SIEM costs including platform labor, Sentinel commitments and Elastic deployment options.",
          "url": "https://costnimbus.com/calculators/siem",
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
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Calculators', href: '/calculators' }, { label: 'SIEM TCO' }]} />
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
          SIEM Total Cost Calculator
        </h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Compare Splunk, Microsoft Sentinel, Elastic and Wazuh with storage, compute and engineering time included.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-[390px_1fr] gap-8 items-start">
        <div className="space-y-5 min-w-0">
          <div className="rounded-2xl p-[1px] calc-gradient-bar">
            <div className="rounded-2xl p-5 sm:p-6 calc-bg-card space-y-5">
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] calc-text-purple">Your environment</h2>
                <a className="lg:hidden text-xs calc-text-primary underline" href="#siem-results">See estimates ↓</a>
              </div>
              <SliderInput label="Log Volume" unit="GB/day" value={gb} min={1} max={1000} step={1}
                onChange={n => change({gb:n})} hint={`${(gb*30).toLocaleString('en-US')} GB ingested in 30 days`} />
              <SliderInput label="Retention Period" unit="days" value={days} min={30} max={730} step={1}
                onChange={n => change({days:n})} />
              <SliderInput label="Monitored Agents / Hosts" unit="" value={hosts} min={1} max={5000} step={1}
                onChange={n => change({hosts:n})} hint="Used for per-host estimates and custom contracts" />
            </div>
          </div>

          <div className="rounded-2xl p-5 calc-panel space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] calc-text-purple">Monthly plans · USD</div>
            <PlanPicker label="Microsoft Sentinel" names={SENTINEL_MODES} value={sentinelMode}
              options={sentinelOptions} onChange={v => change({sentinelMode:v})} />
            <p className="text-xs calc-text-secondary leading-relaxed">
              {Math.abs(difference) < .5 ? 'Both plans round to the same cost.' :
                `The commitment costs ${fmt(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} per month.`}
              {' '}It bills at least 100 GB each day and has a 31-day minimum term.
            </p>
            <div className="pt-4 calc-border-top">
              <PlanPicker label="Elastic Security" names={ELASTIC_MODES} value={elasticMode}
                options={elasticOptions} onChange={v => change({elasticMode:v})} />
            </div>
            <p className="text-xs calc-text-secondary leading-relaxed">Select a plan for each platform. All estimates include platform labor. Serverless uses advertised starting rates.</p>
            {elasticMode === 'hosted' && <>
              <Quote key={`${gb}-${days}-${hosts}`} label="Hosted quote including storage (USD/month)" amount={input.hostedQuote}
                onChange={n => change({hostedQuote:n})} />
              <p className="text-xs calc-text-secondary">Standard starts at {fmt(elastic.hostedStarting)}/month for a 120 GB example across two zones. Enter a quote for this workload. Changing the workload clears this quote.</p>
            </>}
            {elasticMode === 'perHost' && <Quote key="custom" label="All-in price (USD/host/month)" amount={input.hostRate}
              onChange={n => change({hostRate:n})} />}
            <SliderInput label="Managed Elastic labor" unit="h/mo" value={managedHours} min={0} max={300} step={1}
              hint="Applies to Hosted, Serverless and custom contracts. Basic assumes 30 hours." onChange={n => change({managedHours:n})} />
          </div>

          <div className="rounded-2xl p-5 calc-panel text-sm calc-text-secondary leading-relaxed">
            <h2 className="font-semibold mb-2 calc-text-primary">How estimates work</h2>
            <p>Monthly USD at steady volume, 30 ingestion days and {fmt(CARE_RATE)}/hour of platform care. Excludes taxes, egress, incident response and optional services.</p>
            <details className="mt-3">
              <summary className="cursor-pointer calc-text-purple font-semibold">Pricing sources and scope</summary>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed [&_a]:underline">
                <li><a href="https://learn.microsoft.com/en-us/azure/sentinel/billing">Sentinel billing</a> · East US analytics logs, all volume billable. No credits or free sources.</li>
                <li><a href="https://assets.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-15/documents/92354/791780022488142-pricing-document-2026-01-27-1359.pdf">Softcat</a> and{' '}
                  <a href="https://assets.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-15/documents/584424/392860254840716-pricing-document-2026-01-30-1331.pdf">Somerford G-Cloud schedules</a> (January 2026). Annual Cloud Platform and ES Essentials rates divided by 12. Premier is priced separately. Confirm current terms with your supplier.</li>
                <li><a href="https://www.elastic.co/subscriptions">Elastic Basic</a> · AWS us-east-1 Linux on demand, <a href="https://aws.amazon.com/ec2/pricing/on-demand/">EC2</a>, <a href="https://aws.amazon.com/ebs/pricing/">gp3</a> and <a href="https://aws.amazon.com/s3/pricing/">S3 Standard</a>. Sizing is illustrative.</li>
                <li><a href="https://www.elastic.co/pricing/cloud-hosted">Elastic Hosted</a> · Quote for the selected workload. Use an all-in quote before internal labor. Per-host pricing uses your own contract.</li>
                <li><a href="https://www.elastic.co/pricing/serverless-security">Elastic Security Serverless</a> · Essentials and Complete starting rates. Steady-state retention assumes one retained GB for each ingested GB. Actual bills vary by region and usage.</li>
              </ul>
            </details>
          </div>
        </div>

        <div id="siem-results" className="min-w-0 space-y-5 scroll-mt-24" aria-live="polite" role="region" aria-label="Calculation results">
          <div className="flex flex-wrap gap-3 justify-between items-center rounded-2xl p-5 calc-panel">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] calc-text-primary mb-1">Lowest selected estimate</p>
              <h2 className="text-xl font-bold calc-text-primary">{winners.map(id => platformNames[id]).join(' · ')}</h2>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold calc-text-primary">{fmt(lowest)}<span className="text-sm calc-text-secondary">/mo</span></div>
              {days <= 90 && listedVolume && !floor && Math.round(lowest) < Math.round(splunkCost) && <span className="text-xs calc-text-secondary">{fmt(splunkCost - lowest)} below Splunk</span>}
            </div>
            <div className="w-full text-xs calc-text-secondary">
              {costs.elastic === null && <strong>Elastic excluded until you enter a quote. </strong>}
              {floor && <strong>Elastic uses starting rates. </strong>}
              {days > 90 && <strong>Splunk excludes storage beyond 90 days. </strong>}
              {(gb < 50 || gb >= 200) && <strong>Splunk uses an extrapolated rate. </strong>}
              {!listedVolume && gb >= 50 && gb < 200 && <strong>Splunk uses a volume between available purchase increments. </strong>}
              Includes platform care at {fmt(CARE_RATE)}/hour.
            </div>
          </div>
          {results.map(r => {
            const cost = costs[r.id];
            const isWinner = winners.includes(r.id);
            const expanded = showHidden === r.id;
            return (
              <div key={r.id} data-platform={r.id}
                className="rounded-2xl p-[1px] transition-all duration-300"
                style={{ background: isWinner ? 'linear-gradient(135deg, #4ade80, var(--accent-cyan))' : 'var(--border-subtle)' }}>
                <div className="rounded-2xl p-5 sm:p-6 calc-bg-card">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                    <div className="flex flex-1 items-center gap-3">
                      <span aria-hidden className="size-3 shrink-0 rounded-full" style={{background:r.color}} />
                      <div>
                        <h2 className="font-bold text-lg calc-text-primary">{platformNames[r.id]}</h2>
                        <div className="text-xs mt-0.5 calc-text-secondary">{r.tagline}</div>
                      </div>
                    </div>
                    <div className="ml-auto text-right">
                      {cost ? <>
                        <div className="font-bold text-2xl tabular-nums break-all calc-text-primary">
                          {r.id === 'elastic' && floor && <span className="text-xs">From </span>}{fmt(cost.total)}
                        </div>
                        <div className="text-xs calc-text-secondary">per month · {fmt(cost.total * 12)}/yr</div>
                        <div className="text-xs mt-1 calc-text-secondary">${(cost.total / hosts).toFixed(2)}/host per month</div>
                      </> : <strong className="calc-text-secondary">Quote needed</strong>}
                    </div>
                  </div>
                  {cost && <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      <CostTile label={r.id === 'elastic' && quoted ? 'Contract' : r.id === 'sentinel' || (r.id === 'elastic' && floor) ? 'Ingestion' : 'License'} value={fmtK(cost.license)} color="#60a5fa"
                        note={cost.license === 0 ? 'FREE' : undefined} />
                      <CostTile label="Compute" value={fmtK(cost.compute)} color="#a78bfa" note={!cost.compute ? 'Managed' : undefined} />
                      <CostTile label="Storage" value={r.id === 'elastic' && quoted ? 'In quote' : fmtK(cost.storage)} color="#fb923c" />
                      <CostTile label="Engineering" value={fmtK(cost.labor)} color="#f87171" note={`${cost.hours}h/mo`} />
                    </div>
                    <div className="flex rounded-lg overflow-hidden h-2 mb-4">
                      {[cost.license, cost.compute, cost.storage, cost.labor].map((value, i) =>
                        <div key={i} style={{ width: `${value / cost.total * 100}%`, background: ['#60a5fa','#a78bfa','#fb923c','#f87171'][i] }} />)}
                    </div>
                  </>}
                  <div className="mb-4 text-sm calc-text-secondary leading-relaxed">
                    {r.id === 'splunk' && <>
                      <p className="calc-text-primary">{fmt(costs.splunk.license)} license + {fmt(costs.splunk.labor)} platform care (40 hours × {fmt(CARE_RATE)}) = <strong>{fmt(splunkCost)}/month</strong></p>
                      {(gb < 50 || gb >= 200) && <p>Outside 50–199 GB/day, this estimate uses the nearest modeled rate.</p>}
                      {!listedVolume && <p>Illustrative volume. The modeled price bands list 50, 75, 100 and 150 GB/day as purchase options. Confirm a quote for this volume.</p>}
                      {days > 90 && <p>Storage beyond 90 days is excluded.</p>}
                    </>}
                    {r.id === 'sentinel' && <>
                      <p>{sentinelMode === 'payg' ? `${gb} GB/day × $${sentinel.pricePerGB.toFixed(2)}/GB` :
                        `${Math.max(100,gb)} billed GB/day × $${sentinel.pricePerGBAt100}/GB`} × 30 days = {fmt(costs.sentinel.license)}.</p>
                      <p>90 days included, then ${sentinel.storagePricePerGBMonth.toFixed(2)}/GB-month. {fmt(costs.sentinel.labor)} in platform care.</p>
                    </>}
                    {r.id === 'elastic' && elasticMode === 'basic' && <>
                      <p>{nodes} r6g.2xlarge nodes × 730 hours × ${elastic.ec2Hourly} = {fmt(elasticOptions.basic.compute)}. {nodes - 2} data nodes, one master and one Kibana node.</p>
                      <p>{fmt(hot)} gp3 for 30 days with one replica + {fmt(cold)} for {days - 30} days of S3 snapshots. Both include 10% overhead. Labor adds {fmt(elasticOptions.basic.labor)}.</p>
                      <p className="mt-1 text-xs">Assumes one data node per 25 GB/day, at least three. Snapshots require restoration before search.</p>
                    </>}
                    {r.id === 'elastic' && floor && <p>Monthly ingest at ${elasticMode === 'essentials' ? elastic.essentialsIngest : elastic.completeIngest}/GB plus {gb * days} retained GB at ${elasticMode === 'essentials' ? elastic.essentialsRetention : elastic.completeRetention}/GB-month. Actual rates may be higher.</p>}
                    {r.id === 'elastic' && !cost && <p>Enter a quote under Monthly plans to include this scenario. No list price is assumed for your workload.</p>}
                    {r.id === 'elastic' && cost && (elasticMode === 'hosted' || elasticMode === 'perHost') && <p>{fmt(cost.license)} quoted service cost including compute and storage, plus {fmt(cost.labor)} platform care.</p>}
                    {r.id === 'wazuh' && <p>Assumes $400/month of infrastructure regardless of volume, 90 days included and S3 Standard storage thereafter. Validate capacity for your workload.</p>}
                  </div>

                  {/* Strengths & hidden costs toggle */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {r.strengths.map(s => (
                      <span key={s} className="text-[10px] px-2.5 py-1 rounded-full font-semibold"
                        style={{ background: `${r.color}15`, color: 'var(--text-primary)', border: `1px solid ${r.color}30` }}>
                        {s}
                      </span>
                    ))}
                  </div>

                  <button
                    aria-expanded={expanded}
                    onClick={() => setShowHidden(expanded ? null : r.id)}
                    className="text-xs flex items-center gap-1.5 transition-colors"
                    style={{ color: 'var(--text-primary)' }}>
                    <span>{expanded ? '▾' : '▸'}</span>
                    {expanded ? 'Hide' : 'Show'} hidden costs ({r.hiddenCosts.length})
                  </button>

                  {expanded && (
                    <div className="mt-4 pt-4 calc-border-top">
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3 calc-text-red">
                        ⚠ Hidden / Often-Missed Costs
                      </div>
                      <ul className="space-y-2">
                        {r.hiddenCosts.map((c, i) => (
                          <li key={i} className="text-xs flex items-start gap-2 calc-text-secondary">
                            <span className="calc-text-red">⚠</span> {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Comparison table */}
          <div className="rounded-2xl overflow-hidden calc-panel">
            <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(0,212,255,0.03)' }}>
              <div className="text-xs font-bold uppercase tracking-[0.2em] calc-text-secondary">
                Monthly estimates at scale
              </div>
            </div>
            <p className="px-5 pt-3 text-xs calc-text-secondary">Uses your selected plans. A Hosted quote only applies to the current workload. Splunk estimates outside 50–199 GB/day use the nearest rate and exclude extra retention.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="calc-border-row">
                    <th className="px-4 py-3 text-left text-xs font-semibold calc-text-secondary">Scenario</th>
                    {results.map(p => (
                      <th key={p.id} className="px-4 py-3 text-right text-xs font-semibold calc-text-primary">
                        {p.id === 'sentinel' ? 'Sentinel' : platformNames[p.id].split(' ')[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Startup (1 GB/day, 20 hosts, 90 days)', gb: 1, ag: 20, ret: 90 },
                    { label: 'SMB (10 GB/day, 100 hosts, 180 days)', gb: 10, ag: 100, ret: 180 },
                    { label: 'Mid-market (50 GB/day, 500 hosts, 365 days)', gb: 50, ag: 500, ret: 365 },
                    { label: 'Enterprise (200 GB/day, 2K hosts, 365 days)', gb: 200, ag: 2000, ret: 365 },
                  ].map(({ label, gb, ag, ret }) => {
                    const scenario = calculate({...input, gb, hosts: ag, days: ret, hostedQuote: null});
                    return (
                      <tr key={label} className="calc-border-row">
                        <td className="px-4 py-3 text-xs calc-text-secondary">{label}</td>
                        {results.map(({id}) => (
                          <td key={id} className="px-4 py-3 text-right font-semibold text-xs"
                            style={{ color: 'var(--text-primary)', background: scenario.winners.includes(id) ? 'rgba(74,222,128,.12)' : undefined }}>
                            {scenario.winners.includes(id) && <span className="block text-[10px] uppercase">Lowest</span>}
                            {scenario.costs[id] ? fmtK(scenario.costs[id].total) : 'Quote'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Decision guide */}
          <div className="grid md:grid-cols-2 gap-4">
            {[
              { title: 'Choose Wazuh if…', color: '#3EADCF', points: ['< 50 GB/day ingestion', 'You have ops engineering capacity', 'Open-source is a hard requirement', 'Compliance-driven (HIPAA, PCI rules included)'] },
              { title: 'Choose Sentinel if…', color: '#00A4EF', points: ['Microsoft/Azure shop', 'M365 E5 already licensed', 'Need native Azure integrations', 'Want managed SOAR (Playbooks)'] },
              { title: 'Choose Elastic if…', color: '#FEC514', points: ['Need powerful full-text search', 'Mixed SIEM + observability use case', 'Comfortable managing Elasticsearch', 'Compare hosted, serverless and self-managed costs'] },
              { title: 'Choose Splunk if…', color: '#65A637', points: ['Enterprise with compliance mandate', 'Need 2,400+ integrations', 'Budget is not the primary concern', 'Complex SPL queries and dashboards'] },
            ].map(({ title, color, points }) => (
              <div key={title} className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: `1px solid ${color}30` }}>
                <div className="font-bold text-sm mb-3 calc-text-primary">{title}</div>
                <ul className="space-y-1.5">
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
  label, unit, value, min, max, step, onChange, hint, accentColor = 'var(--accent-purple)',
}: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; hint?: string; accentColor?: string;
}) {
  // Keep partial entries editable, e.g. the first digit of 365 days.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-sm font-semibold calc-text-primary">{label}</span>
        <label className="text-sm font-bold font-mono px-2 py-1 rounded-lg"
          style={{ background: 'rgba(168,85,247,0.08)', color: 'var(--text-primary)', border: '1px solid rgba(168,85,247,0.15)' }}>
          <input
            type="number" inputMode="numeric" min={min} max={max} step={step} required
            value={draft ?? value} aria-label={unit ? `${label} (${unit})` : label}
            className="w-[7ch] text-base text-right invalid:text-red-500"
            onFocus={e => e.currentTarget.select()}
            onChange={({ currentTarget: input }) => {
              setDraft(input.value);
              if (input.validity.valid) onChange(input.valueAsNumber);
            }}
            onBlur={({ currentTarget: input }) => {
              if (input.validity.rangeOverflow) onChange(max);
              if (input.validity.rangeUnderflow) onChange(min);
              setDraft(null);
            }}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          /> {unit}
        </label>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-6 cursor-pointer"
        aria-label={label}
        style={{ accentColor }}
      />
      {hint && <div className="text-xs mt-2 calc-text-secondary">{hint}</div>}
    </div>
  );
}

function CostTile({ label, value, color, note }: { label: string; value: string; color: string; note?: string }) {
  return (
    <div className="rounded-xl p-3 text-center" style={{ background: `${color}0d`, border: `1px solid ${color}25` }}>
      <div className="text-[10px] font-bold uppercase tracking-wider break-words mb-1 calc-text-secondary">{label}</div>
      <div className="font-bold text-sm calc-text-primary break-all">
        {note === 'FREE' ? 'FREE' : note === 'Managed' ? 'Managed' : value}
      </div>
      {note && note !== 'FREE' && note !== 'Managed' && (
        <div className="text-[10px] mt-0.5 calc-text-secondary">{note}</div>
      )}
    </div>
  );
}

function NewsletterCTA() {
  return (
    <NewsletterCard
      size="md"
      headline="SIEM cost tactics in your inbox"
      description="Real savings from engineers — SIEM pricing breakdowns, migration strategies, and optimization tips every Friday."
    />
  );
}
