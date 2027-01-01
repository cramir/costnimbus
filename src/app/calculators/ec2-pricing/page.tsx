'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';

import { INSTANCES, quote, type Mode } from './pricing';

const FAQ = [
  ['How much do Reserved Instances save vs On-Demand?', 'Compare your running hours with the full commitment. Reservations can cost more for part-time workloads.'],
  ['When should I use Spot Instances?', 'Consider Spot for interruptible jobs. Enter your own Linux Spot price for the selected size and Availability Zone. Rates and availability can change.'],
];

// Group by family
const FAMILIES = [...new Set(INSTANCES.map(i => i.family))];

function fmt(n: number, dp = 2): string {
  if (n >= 10000) return `$${Math.round(n).toLocaleString()}`;
  if (n >= 1000) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;
}

interface PricingMode {
  key: Mode;
  label: string;
  color: string;
  bestFor: string;
}

const PRICING_MODES: PricingMode[] = [
  { key: 'onDemand',     label: 'On-Demand',          color: '#f87171', bestFor: 'Dev/test, short workloads, unpredictable traffic' },
  { key: 'spot',         label: 'Spot',                color: '#facc15', bestFor: 'Batch, data processing, fault-tolerant workloads' },
  { key: 'ri1yrNoUp',   label: '1yr Reserved (No Up)',  color: '#60a5fa', bestFor: 'Predictable workloads, prefer cash flow' },
  { key: 'ri1yrPartUp', label: '1yr Reserved (Part Up)', color: '#34d399', bestFor: 'Predictable workloads, balanced commitment' },
  { key: 'ri1yrAllUp',  label: '1yr Reserved (All Up)',  color: '#4ade80', bestFor: 'Maximize savings with 1yr commitment' },
  { key: 'ri3yrNoUp',   label: '3yr Reserved (No Up)',  color: '#a78bfa', bestFor: 'Long-term stable workloads' },
  { key: 'ri3yrPartUp', label: '3yr Reserved (Part Up)', color: '#e879f9', bestFor: 'Long-term usage with a smaller initial payment' },
  { key: 'ri3yrAllUp',  label: '3yr Reserved (All Up)', color: '#c084fc', bestFor: 'Maximum savings, 3yr commitment' },
];

export default function EC2PricingCalculator() {
  const [selectedFamily, setSelectedFamily] = useState(FAMILIES[0]);
  const [selectedInstance, setSelectedInstance] = useState<(typeof INSTANCES)[number]>(INSTANCES[0]);
  const [count, setCount] = useState(3);
  const [hoursPerMonth, setHoursPerMonth] = useState(730);

  const [spotInput, setSpotInput] = useState('');
  const spot = Number(spotInput) > 0 && Number(spotInput) <= 10000 ? Number(spotInput) : null;

  const results = useMemo(() => {
    const modes = PRICING_MODES.flatMap(mode => {
      const cost = quote(selectedInstance, mode.key, count, hoursPerMonth, spot);
      return cost ? [{ ...mode, ...cost }] : [];
    });
    return {
      modes,
      peakMonthly: Math.max(...modes.map(m => m.monthly)),
      spotMonthly: modes.find(m => m.key === 'spot')?.monthly,
      ri3yrMonthly: modes.find(m => m.key === 'ri3yrAllUp')!.monthly,
      onDemandMonthly: modes[0].monthly,
    };
  }, [selectedInstance, count, hoursPerMonth, spot]);

  const instancesInFamily = INSTANCES.filter(i => i.family === selectedFamily);

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "EC2 Pricing Calculator",
          "description": "Compare EC2 On-Demand, Reserved Instance and user-entered Spot rates. Estimate Linux compute costs for your instance size, count and running hours.",
          "url": "https://costnimbus.com/calculators/ec2-pricing/",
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
      <div className="max-w-7xl mx-auto px-6">
        <Breadcrumb items={[
          { label: 'Calculators', href: '/calculators' },
          { label: 'EC2 Pricing Calculator' },
        ]} />

        {/* Header */}
        <div className="mb-10 mt-6">
          <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-4 py-1.5 rounded-full calc-badge-purple">
            💰 EC2 Pricing Calculator
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight"
            style={{
              fontFamily: 'var(--font-space-grotesk)',
              background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--accent-purple) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
            On-Demand vs Reserved vs Spot
          </h1>
          <p className="text-lg max-w-2xl calc-desc">
            Compare Linux compute in US East (N. Virginia) across six Standard Reserved Instance terms.
            Running hours affect On-Demand and Spot only. Reservations cover the full term.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
          {/* Left: Inputs */}
          <div className="md:col-span-1 lg:col-span-2 space-y-5">
            {/* Instance Family */}
            <div className="rounded-2xl p-5 calc-panel">
              <label className="text-xs font-bold uppercase tracking-widest block mb-3 calc-text-muted">
                Instance Family
              </label>
              <div className="space-y-1.5">
                {FAMILIES.map(fam => (
                  <button key={fam} onClick={() => {
                    setSelectedFamily(fam);
                    setSpotInput('');
                    const first = INSTANCES.find(i => i.family === fam);
                    if (first) setSelectedInstance(first);
                  }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all font-medium"
                    style={{
                      background: selectedFamily === fam ? 'rgba(168,85,247,0.12)' : 'var(--bg-tertiary)',
                      color: selectedFamily === fam ? 'var(--accent-purple)' : 'var(--text-secondary)',
                      border: `1px solid ${selectedFamily === fam ? 'rgba(168,85,247,0.3)' : 'transparent'}`,
                    }}>
                    {fam}
                  </button>
                ))}
              </div>
            </div>

            {/* Instance Size */}
            <div className="rounded-2xl p-5 calc-panel">
              <label className="text-xs font-bold uppercase tracking-widest block mb-3 calc-text-muted">
                Instance Size
              </label>
              <div className="space-y-2">
                {instancesInFamily.map(inst => (
                  <button key={inst.name} onClick={() => { setSelectedInstance(inst); setSpotInput(''); }}
                    className="w-full text-left px-4 py-3 rounded-xl transition-all"
                    style={{
                      background: selectedInstance.name === inst.name ? 'rgba(0,212,255,0.08)' : 'var(--bg-tertiary)',
                      border: `1px solid ${selectedInstance.name === inst.name ? 'rgba(0,212,255,0.3)' : 'transparent'}`,
                    }}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold font-mono"
                        style={{ color: selectedInstance.name === inst.name ? 'var(--accent-cyan)' : 'var(--text-primary)' }}>
                        {inst.name}
                      </span>
                      <span className="text-xs font-semibold calc-text-muted">
                        {fmt(inst.onDemand, 4)}/hr
                      </span>
                    </div>
                    <div className="text-xs mt-1 calc-text-muted">
                      {inst.vcpus} vCPU · {inst.ramGB} GiB RAM
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Count */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Number of Instances
                </label>
                <span className="text-sm font-bold font-mono calc-text-cyan">
                  {count}x
                </span>
              </div>
              <input type="range" min={1} max={100} step={1} value={count} onChange={e => setCount(+e.target.value)}
                className="w-full accent-cyan-400 mb-2"
                aria-label="Number of instances" />
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 5, 10, 25].map(v => (
                  <button key={v} onClick={() => setCount(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: count === v ? 'rgba(0,212,255,0.15)' : 'var(--bg-tertiary)',
                      color: count === v ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      border: `1px solid ${count === v ? 'rgba(0,212,255,0.3)' : 'transparent'}`,
                    }}>
                    {v}x
                  </button>
                ))}
              </div>
            </div>

            {/* Hours/month */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Hours / Month
                </label>
                <span className="text-sm font-bold font-mono calc-text-purple">
                  {hoursPerMonth}h
                </span>
              </div>
              <input type="range" min={0} max={730} step={1} value={hoursPerMonth} onChange={e => setHoursPerMonth(+e.target.value)}
                className="w-full accent-purple-400 mb-2"
                aria-label="Hours per month" />
              <div className="grid grid-cols-3 gap-1.5">
                {[160, 480, 730].map(v => (
                  <button key={v} onClick={() => setHoursPerMonth(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: hoursPerMonth === v ? 'rgba(168,85,247,0.15)' : 'var(--bg-tertiary)',
                      color: hoursPerMonth === v ? 'var(--accent-purple)' : 'var(--text-muted)',
                      border: `1px solid ${hoursPerMonth === v ? 'rgba(168,85,247,0.3)' : 'transparent'}`,
                    }}>
                    {v === 160 ? '22% (dev)' : v === 480 ? '66% (partial)' : '100% (full)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-5 calc-panel">
              <label className="text-sm font-semibold calc-text-primary">
                Optional Spot rate for {selectedInstance.name} (USD/hour)
                <input type="number" inputMode="decimal" step="any" min={0} max={10000}
                  className="mt-2 rounded-lg w-full p-2 calc-bar-bg" placeholder="Enter a quote"
                  value={spotInput} onChange={e => setSpotInput(e.target.value)} />
              </label>
              <p className="mt-2 text-xs calc-text-muted">
                {spotInput && spot === null && 'Enter a positive rate up to $10,000. '}
                Look up <a className="underline" href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances-history.html">Spot price history</a> for your Availability Zone.
                Changing the size clears the quote.
              </p>
            </div>

            <div className="rounded-2xl p-5 calc-highlight">
              <div className="text-xs font-bold uppercase tracking-widest mb-2 calc-text-cyan">
                Selected: {selectedInstance.name}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['vCPUs', selectedInstance.vcpus],
                  ['RAM', `${selectedInstance.ramGB} GiB`],
                  ['On-Demand', `${fmt(selectedInstance.onDemand, 4)}/hr`],
                  ['Spot quote', spot ? `$${spot}/hr` : 'Not entered'],
                ].map(([label, val]) => (
                  <div key={String(label)}>
                    <span className="calc-text-muted">{label}: </span>
                    <span className="font-bold calc-text-primary">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Results */}
          <div className="md:col-span-1 lg:col-span-3 space-y-6 lg:sticky lg:top-28" aria-live="polite" role="region" aria-label="Calculation results">
            {/* Headline savings */}
            <div className="rounded-2xl p-6 relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(168,85,247,0.08) 0%, rgba(0,212,255,0.06) 100%)',
                border: '1px solid rgba(168,85,247,0.25)',
              }}>
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-20" style={{ background: 'var(--accent-purple)' }} />
              <div className="relative grid sm:grid-cols-3 gap-4 break-words">
                <div className="text-center">
                  <div className="text-xs font-bold uppercase tracking-widest mb-1 calc-text-muted">On-Demand</div>
                  <div className="text-2xl font-black calc-text-red">{fmt(results.onDemandMonthly)}</div>
                  <div className="text-xs calc-text-muted">per month</div>
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold uppercase tracking-widest mb-1 calc-text-muted">Spot quote</div>
                  <div className="text-2xl font-black" style={{ color: '#facc15' }}>{results.spotMonthly !== undefined ? fmt(results.spotMonthly) : '—'}</div>
                  <div className="text-xs" style={{ color: '#facc15' }}>{spot ? 'per month' : 'Enter a rate'}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold uppercase tracking-widest mb-1 calc-text-muted">3yr RI (all up)</div>
                  <div className="text-2xl font-black" style={{ color: '#c084fc' }}>{fmt(results.ri3yrMonthly)}</div>
                  <div className="text-xs" style={{ color: '#c084fc' }}>per month, amortized</div>
                </div>
              </div>
            </div>

            {/* All pricing modes bar chart */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-5 calc-text-muted">
                Monthly Cost by Pricing Mode
              </h3>
              <div className="space-y-3">
                {results.modes.map((mode, i) => {
                  const pct = (mode.monthly / results.peakMonthly) * 100;
                  return (
                    <div key={mode.key}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-semibold calc-text-primary">{mode.label}</span>
                        <div className="flex items-center gap-3">
                          {i > 0 && mode.savings !== null && (
                            <span className={mode.savings < 0 ? 'text-xs calc-text-red' : 'text-xs calc-text-green'}>
                              {Math.abs(mode.savings * 100).toFixed(1)}% {mode.savings < 0 ? 'more' : 'less'}
                            </span>
                          )}
                          <span className="text-sm font-bold font-mono" style={{ color: mode.color }}>
                            {fmt(mode.monthly)}
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 rounded-full overflow-hidden calc-bar-bg">
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: i === 0 ? mode.color : mode.color + 'CC' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Annual savings table */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
                Annual Savings vs On-Demand ({count}x {selectedInstance.name})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-xs">
                  <thead>
                    <tr className="calc-border-row">
                      {['Pricing Mode', 'Effective /hr', 'Upfront', '/mo', 'Annual', 'Saved/yr'].map(h => (
                        <th key={h} className="pb-3 text-left font-bold uppercase tracking-wider calc-text-muted">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.modes.map((mode, i) => (
                      <tr key={mode.key} className="calc-border-row">
                        <td className="py-2.5 font-semibold" style={{ color: mode.color }}>{mode.label}</td>
                        <td className="py-2.5 font-mono calc-text-secondary">{fmt(mode.rate, 6)}</td>
                        <td className="py-2.5 font-mono calc-text-secondary">{fmt(mode.upfrontCost)}</td>
                        <td className="py-2.5 font-mono font-bold calc-text-primary">{fmt(mode.monthly)}</td>
                        <td className="py-2.5 font-mono calc-text-secondary">{fmt(mode.annual)}</td>
                        <td className="py-2.5 font-bold" style={{ color: mode.annualSaving < 0 ? '#f87171' : 'var(--text-primary)' }}>
                          {i === 0 ? '—' : `${mode.annualSaving < 0 ? '−' : '+'}${fmt(Math.abs(mode.annualSaving))}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs calc-text-muted">Hourly rates are per instance. Fleet totals spread upfront fees across the full term. Negative savings mean higher costs than On-Demand.</p>
              </div>
            </div>

            {/* Decision guide */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
                Which Pricing Mode Should You Use?
              </h3>
              <div className="space-y-3">
                {PRICING_MODES.map(mode => (
                  <div key={mode.key} className="flex items-start gap-3 p-3 rounded-xl calc-bar-bg">
                    <div className="w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0" style={{ background: mode.color }} />
                    <div>
                      <span className="text-xs font-bold" style={{ color: mode.color }}>{mode.label}: </span>
                      <span className="text-xs calc-text-secondary">{mode.bestFor}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pro tips */}
            <div className="rounded-2xl p-6"
              style={{ background: 'rgba(0,212,255,0.04)', border: '1px solid rgba(0,212,255,0.2)' }}>
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-cyan">
                💡 Pro Tips to Maximize Savings
              </h3>
              <div className="space-y-3 text-xs calc-text-secondary">
                {[
                  { tip: 'Check architecture', detail: 'Verify ARM64 compatibility and benchmark before moving to Graviton.' },
                  { tip: 'Plan for interruption', detail: 'Only move jobs to Spot when retries and delays are acceptable.' },
                  { tip: 'Right-size before committing', detail: 'Check CPU/memory utilization with CloudWatch for 2+ weeks before buying Reserved Instances. Committing to an oversized instance wastes money.' },
                ].map(({ tip, detail }) => (
                  <div key={tip} className="flex items-start gap-2">
                    <span className="calc-text-cyan">→</span>
                    <div><span className="font-bold calc-text-primary">{tip}: </span>{detail}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Newsletter CTA */}
            <NewsletterCard
              headline="Plan your EC2 budget"
              description="Get practical guides to instance sizing, commitments and cloud costs."
            />

            {/* Pricing notes */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="text-xs font-bold uppercase tracking-widest mb-2 calc-text-muted">
                Pricing Notes
              </div>
              <ul className="text-xs space-y-1.5 calc-text-muted">
                <li>US East (N. Virginia), shared Linux, USD list prices checked January 1, 2027.</li>
                <li>Standard reservations use 8,760 hours per year, or 730 hours per average month.</li>
                <li>Spot assumes the entered rate throughout all running hours. Interruption costs are excluded.</li>
                <li>Excludes EBS, data transfer, surplus CPU credits, taxes and additional software.</li>
                <li>See AWS <a className="underline" href="https://aws.amazon.com/ec2/pricing/on-demand/">On-Demand</a> and <a className="underline" href="https://aws.amazon.com/ec2/pricing/reserved-instances/pricing/">Reserved pricing</a>.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Related */}
        <section className="mt-16 pt-10 calc-border-top">
          <h2 className="text-lg font-bold mb-5 calc-related-heading">
            Related Calculators
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { href: '/calculators/cloud-compare', icon: '⚖️', title: 'Cloud Provider Comparison', desc: 'AWS vs Azure vs GCP cost estimates' },
              { href: '/calculators/serverless', icon: '⚡', title: 'Serverless Cost Calculator', desc: 'Lambda vs Azure Functions vs GCP vs CF Workers' },
              { href: '/calculators/managed-db', icon: '🗃️', title: 'Managed Database Calculator', desc: 'RDS vs Aurora vs PlanetScale vs Neon' },
            ].map(r => (
              <Link key={r.href} href={r.href}
                className="group rounded-xl p-4 flex items-start gap-3 transition-all hover:-translate-y-0.5 calc-panel">
                <span className="text-2xl">{r.icon}</span>
                <div>
                  <div className="text-sm font-semibold mb-0.5 group-hover:text-cyan-400 transition-colors calc-text-primary">{r.title}</div>
                  <div className="text-xs calc-text-muted">{r.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section className="max-w-4xl mx-auto px-6 mt-6 space-y-4">
        {FAQ.map(([question, answer]) => (
          <details className="rounded-2xl p-5 calc-panel text-sm calc-text-secondary" key={question}>
            <summary className="cursor-pointer font-bold">{question}</summary>
            <p className="mt-2">{answer}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
