'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { estimateEbsCosts } from './pricing';

function fmt(n: number): string {
  if (n > 0 && n < 0.01) return '<$0.01';
  if (n >= 10000) return `$${Math.round(n).toLocaleString('en-US')}`;
  if (n >= 1000) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function EBSStorageCalculator() {
  const [sizeGB, setSizeGB] = useState(500);
  const [iops, setIops] = useState(3000);
  const [throughputMBs, setThroughputMBs] = useState(125);
  const [volumes, setVolumes] = useState(1);
  const [hours, setHours] = useState(730);

  const [transactions, setTransactions] = useState('');
  const tx = transactions === '' ? 0 : Number(transactions);
  const validTx = Number.isSafeInteger(tx) && tx >= 0;
  const results = useMemo(() => estimateEbsCosts(sizeGB, iops, throughputMBs, volumes, hours, tx),
    [sizeGB, iops, throughputMBs, volumes, hours, tx]);
  const maxCost = Math.max(0, ...results.costs.map(c => c.total ?? 0));

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "EBS Volume Cost Calculator",
          "description": "Compare AWS EBS (gp3, gp2, io2), Azure Disk, and GCP Persistent Disk monthly costs. Compare illustrative costs and validated regional gp2/gp3 volume specifications.",
          "url": "https://costnimbus.com/calculators/ebs-storage",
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
              "name": "Should I use gp3 or gp2 for EBS volumes?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "gp3 storage costs 20% less than gp2 at baseline and includes 3,000 IOPS and 125 MiB/s. Compare sustained performance, size, and provisioning constraints."
              }
            },
            {
              "@type": "Question",
              "name": "When should I use io2 Block Express?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Use io2 for databases and latency-sensitive applications that need guaranteed IOPS above 16,000 or sub-millisecond latency. io2 Block Express supports up to 256,000 IOPS and 4,000 MiB/s throughput."
              }
            }
          ]
        }) }}
      />
      <div className="max-w-7xl mx-auto px-6">
        <Breadcrumb items={[
          { label: 'Calculators', href: '/calculators' },
          { label: 'EBS Storage Calculator' },
        ]} />

        {/* Header */}
        <div className="mb-10 mt-6">
          <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-4 py-1.5 rounded-full calc-badge-purple">
            💾 EBS Storage Calculator
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight"
            style={{
              fontFamily: 'var(--font-space-grotesk)',
              background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--accent-purple) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
            gp3 vs gp2 vs io2 vs Azure vs GCP
          </h1>
          <p className="text-lg max-w-2xl calc-desc">
            Compare monthly costs across AWS EBS volume types, Azure Managed Disks, and GCP Persistent Disks.
            gp3 storage rates are ~20% lower than gp2 at baseline — enter your specs and compare illustrative costs and validated gp2/gp3 volume specifications.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
          {/* Left: Inputs */}
          <div className="md:col-span-1 lg:col-span-2 space-y-5">
            {/* Storage Size */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Storage Size
                </label>
                <span className="text-sm font-bold font-mono calc-text-cyan">
                  {sizeGB.toLocaleString('en-US')} GiB
                </span>
              </div>
              <input type="range" min={1} max={16384} step={1} value={sizeGB} onChange={e => setSizeGB(+e.target.value)}
                className="w-full accent-cyan-400 mb-2"
                aria-label="Storage size in GiB" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[100, 500, 2000, 8000].map(v => (
                  <button key={v} onClick={() => setSizeGB(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: sizeGB === v ? 'rgba(0,212,255,0.15)' : 'var(--bg-tertiary)',
                      color: sizeGB === v ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      border: `1px solid ${sizeGB === v ? 'rgba(0,212,255,0.3)' : 'transparent'}`,
                    }}>
                    {v >= 1000 ? `${v.toLocaleString('en-US')} GiB` : `${v} GiB`}
                  </button>
                ))}
              </div>
            </div>

            {/* IOPS */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Target sustained IOPS per volume
                </label>
                <span className="text-sm font-bold font-mono calc-text-purple">
                  {iops.toLocaleString('en-US')}
                </span>
              </div>
              <input type="range" min={100} max={64000} step={1} value={iops} onChange={e => setIops(+e.target.value)}
                className="w-full accent-purple-400 mb-2"
                aria-label="Target sustained IOPS per volume" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[3000, 8000, 16000, 64000].map(v => (
                  <button key={v} onClick={() => setIops(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: iops === v ? 'rgba(168,85,247,0.15)' : 'var(--bg-tertiary)',
                      color: iops === v ? 'var(--accent-purple)' : 'var(--text-muted)',
                      border: `1px solid ${iops === v ? 'rgba(168,85,247,0.3)' : 'transparent'}`,
                    }}>
                    {v >= 1000 ? `${v / 1000}K` : v}
                  </button>
                ))}
              </div>
              <p className="text-[10px] mt-2 calc-text-muted">
                gp3: up to 80K IOPS depending on size and throughput; this input models up to 64K. gp2: 3 IOPS/GiB baseline (100–16K).
              </p>
            </div>

            {/* Throughput */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Target throughput (MiB/s per volume)
                </label>
                <span className="text-sm font-bold font-mono calc-text-cyan">
                  {throughputMBs} MiB/s
                </span>
              </div>
              <input type="range" min={12} max={1200} step={1} value={throughputMBs} onChange={e => setThroughputMBs(+e.target.value)}
                className="w-full accent-cyan-400 mb-2"
                aria-label="Target throughput in MiB/s" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[125, 250, 500, 1000].map(v => (
                  <button key={v} onClick={() => setThroughputMBs(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: throughputMBs === v ? 'rgba(0,212,255,0.15)' : 'var(--bg-tertiary)',
                      color: throughputMBs === v ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      border: `1px solid ${throughputMBs === v ? 'rgba(0,212,255,0.3)' : 'transparent'}`,
                    }}>
                    {v} MiB/s
                  </button>
                ))}
              </div>
              <p className="text-[10px] mt-2 calc-text-muted">
                gp3: 125–2,000 MiB/s, at most 0.25 MiB/s per provisioned IOPS; this input models up to 1,200.
              </p>
            </div>

            {/* Number of Volumes */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest calc-text-muted">
                  Number of Volumes
                </label>
                <span className="text-sm font-bold font-mono calc-text-purple">
                  {volumes}x
                </span>
              </div>
              <input type="range" min={1} max={100} step={1} value={volumes} onChange={e => setVolumes(+e.target.value)}
                className="w-full accent-purple-400 mb-2"
                aria-label="Number of volumes" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[1, 5, 10, 50].map(v => (
                  <button key={v} onClick={() => setVolumes(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: volumes === v ? 'rgba(168,85,247,0.15)' : 'var(--bg-tertiary)',
                      color: volumes === v ? 'var(--accent-purple)' : 'var(--text-muted)',
                      border: `1px solid ${volumes === v ? 'rgba(168,85,247,0.3)' : 'transparent'}`,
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
                  Hours the volume exists per month
                </label>
                <span className="text-sm font-bold font-mono calc-text-cyan">
                  {hours}h
                </span>
              </div>
              <input type="range" min={1} max={730} step={1} value={hours} onChange={e => setHours(+e.target.value)}
                className="w-full accent-cyan-400 mb-2"
                aria-label="Hours the volume exists per month" />
              <div className="grid grid-cols-3 gap-1.5">
                {[160, 480, 730].map(v => (
                  <button key={v} onClick={() => setHours(v)}
                    className="py-1.5 text-xs rounded-lg font-semibold transition-all"
                    style={{
                      background: hours === v ? 'rgba(0,212,255,0.15)' : 'var(--bg-tertiary)',
                      color: hours === v ? 'var(--accent-cyan)' : 'var(--text-muted)',
                      border: `1px solid ${hours === v ? 'rgba(0,212,255,0.3)' : 'transparent'}`,
                    }}>
                    {v === 160 ? '160h provisioned' : v === 480 ? '480h provisioned' : 'Full month'}
                  </button>
                ))}
              </div>
              <p className="text-xs mt-3 calc-text-muted">
                Keep Full month for volumes retained between compute runs, even if instances are stopped or disks detached.
                Use a shorter duration only when the volume is released; estimates prorate a 730-hour modeled month.
                Other providers may meter differently.
              </p>
            </div>

            <div className="rounded-2xl p-5 calc-panel">
              <label htmlFor="standard-tx" className="block text-xs font-bold uppercase tracking-widest calc-text-muted">
                Azure Standard SSD transactions per disk-hour
              </label>
              <input id="standard-tx" type="number" min="0" step="1" value={transactions} placeholder="Storage only"
                aria-invalid={!validTx} aria-describedby="standard-note" onChange={e => setTransactions(e.target.value)}
                className="mt-3 w-full min-w-0 rounded-lg border p-2 calc-border calc-text-primary" />
              <p id="standard-note" className="text-xs mt-2 calc-text-muted">
                {validTx ? 'Optional. Assume steady hourly activity. Count one transaction per 256 KiB or part of each I/O. The hourly cap depends on the disk tier.'
                  : 'Enter zero or a positive whole number.'}
              </p>
            </div>

            {/* Config summary */}
            <div className="rounded-2xl p-5 calc-highlight">
              <div className="text-xs font-bold uppercase tracking-widest mb-2 calc-text-cyan">
                Configuration
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Storage', `${sizeGB.toLocaleString('en-US')} GiB`],
                  ['IOPS', iops.toLocaleString('en-US')],
                  ['Throughput', `${throughputMBs} MiB/s`],
                  ['Volumes', `${volumes}x`],
                  ['Provisioned time', `${hours}h/mo`],
                  ['Total Storage', `${(sizeGB * volumes / 1024).toFixed(2)} TiB`],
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
            {/* gp3 vs gp2 callout */}
            {results.gp3VsGp2Savings > 0 && (
              <div className="rounded-2xl p-6 relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(74,222,128,0.08) 0%, rgba(0,212,255,0.06) 100%)',
                  border: '1px solid rgba(74,222,128,0.25)',
                }}>
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-20" style={{ background: '#4ade80' }} />
                <div className="relative flex items-center gap-4">
                  <span className="text-3xl">💡</span>
                  <div>
                    <div className="text-sm font-bold mb-1 calc-text-green">
                      gp3 saves {results.gp3VsGp2Savings.toFixed(1)}% vs gp2
                    </div>
                    <div className="text-xs calc-text-secondary">
                      You&apos;d save <span className="font-bold calc-text-green">{fmt(results.gp3VsGp2AnnualSavings)}/year</span> by
                      switching from gp2 to gp3. Both rows meet the modeled sustained volume targets.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* io2 vs io1 note */}
            <div className="rounded-2xl p-4 calc-highlight">
              <div className="flex items-center gap-3">
                <span className="text-xl">📌</span>
                <div className="text-xs calc-text-secondary">
                  <span className="font-bold calc-text-cyan">io2 vs io1:</span> Compare current regional tier pricing and performance specifications before provisioning either; these rows are not validated here.
                </div>
              </div>
            </div>

            {/* Sorted bar chart */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-5 calc-text-muted">
                Monthly Cost by Volume Type (sorted by estimated price)
              </h3>
              <p className="text-xs mb-4 calc-text-muted">
                The trophy marks the lowest-priced validated match (regional AWS gp2/gp3 only).
                Other prices are illustrative. Actual performance also depends on instance limits and I/O size.
              </p>
              {!results.cheapest && <p className="text-sm mb-4 calc-text-muted">No validated match for these targets.</p>}
              <div className="space-y-3">
                {results.costs.map(vol => {
                  const pct = maxCost > 0 ? ((vol.total ?? 0) / maxCost) * 100 : 0;
                  const isCheapest = vol.key === results.cheapest?.key;
                  const barColor = vol.provider === 'AWS' ? '#FF9900' : vol.provider === 'Azure' ? '#0078D4' : '#4285F4';
                  return (
                    <div key={vol.key}>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                        <div className="flex items-center gap-2">
                          {isCheapest && <span className="text-sm">🏆</span>}
                          <span className="text-sm font-semibold" style={{ color: isCheapest ? '#4ade80' : 'var(--text-primary)' }}>
                            {vol.name}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                            style={{ background: `${barColor}20`, color: barColor, border: `1px solid ${barColor}40` }}>
                            {vol.provider}
                          </span>
                        </div>
                        <span className="text-sm font-bold font-mono" style={{ color: isCheapest ? '#4ade80' : 'var(--text-primary)' }}>
                          {vol.total === null ? 'Not available' : `${fmt(vol.total)}/mo`}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full overflow-hidden calc-bar-bg">
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${vol.total === null ? 0 : Math.max(2, pct)}%`, background: isCheapest ? '#4ade80' : barColor + 'AA' }} />
                      </div>
                      <div className="flex justify-between mt-1 text-[10px] calc-text-muted">
                        <span>{vol.match !== 'unverified' && vol.total !== null && `${vol.effectiveIops.toLocaleString('en-US')} IOPS · ${vol.effectiveThroughput} MiB/s`}</span>
                        <span>{vol.annual === null ? '' : `${fmt(vol.annual)}/yr`}</span>
                      </div>
                      <p className="text-xs mt-1 calc-text-muted">{vol.reason}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Annual projection by provider */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
                Annual Projection by Provider
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="calc-border-row">
                      {['Volume Type', 'Provider', '/mo', 'Annual', 'Eligibility'].map(h => (
                        <th key={h} className="pb-3 text-left font-bold uppercase tracking-wider calc-text-muted">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.costs.map(vol => {
                      const barColor = vol.provider === 'AWS' ? '#FF9900' : vol.provider === 'Azure' ? '#0078D4' : '#4285F4';
                      return (
                        <tr key={vol.key} className="calc-border-row">
                          <td className="py-2.5 font-semibold" style={{ color: vol.key === results.cheapest?.key ? '#4ade80' : 'var(--text-primary)' }}>
                            {vol.key === results.cheapest?.key && '🏆 '}{vol.key}
                          </td>
                          <td className="py-2.5" style={{ color: barColor }}>{vol.provider}</td>
                          <td className="py-2.5 font-mono font-bold calc-text-primary">{vol.total === null ? 'Not available' : fmt(vol.total)}</td>
                          <td className="py-2.5 font-mono calc-text-secondary">{vol.annual === null ? '—' : fmt(vol.annual)}</td>
                          <td className="py-2.5 calc-text-muted">{vol.match === 'eligible' ? 'Meets targets' : vol.match === 'does-not-meet' ? 'Does not meet targets' : 'Unverified'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Decision guide */}
            <div className="rounded-2xl p-6 calc-panel">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
                Best For... Decision Guide
              </h3>
              <div className="space-y-3">
                {[
                  { color: '#FF9900', label: 'gp3', text: 'Most workloads. General-purpose SSD. Tune IOPS and throughput within size and ratio limits.' },
                  { color: '#FF9900', label: 'io2', text: 'Databases needing higher performance or durability. Production MySQL, PostgreSQL, Oracle.' },
                  { color: '#FF9900', label: 'st1', text: 'Big data, Kafka, data warehouses, log processing. Sequential read/write at low cost.' },
                  { color: '#FF9900', label: 'sc1', text: 'Cold archives, infrequent access. Cheapest AWS block storage.' },
                  { color: '#0078D4', label: 'Azure Premium v2', text: 'Azure workloads needing flexible IOPS/throughput tuning, like gp3 on AWS.' },
                  { color: '#4285F4', label: 'GCP PD-Balanced', text: 'GCP general purpose with solid included IOPS. Good default choice.' },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3 p-3 rounded-xl calc-bar-bg">
                    <div className="w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0" style={{ background: item.color }} />
                    <div>
                      <span className="text-xs font-bold" style={{ color: item.color }}>{item.label}: </span>
                      <span className="text-xs calc-text-secondary">{item.text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Newsletter CTA */}
            <NewsletterCard
              headline="EBS pricing changes. We track it."
              description="Get alerts when block storage prices drop or new volume types launch."
            />

            {/* Pricing notes */}
            <div className="rounded-2xl p-5 calc-panel">
              <div className="text-xs font-bold uppercase tracking-widest mb-2 calc-text-muted">
                Pricing Notes
              </div>
              <ul className="text-xs space-y-1.5 calc-text-muted">
                <li>• Prices checked January 2027. Estimates prorate a 730-hour month. Only regional AWS gp2 and gp3 enter the validated ranking.</li>
                <li>• <a className="underline" href="https://aws.amazon.com/ebs/pricing/">AWS N. Virginia</a> · gp2 includes 3 IOPS per GiB, with a floor of 100 and a ceiling of 16,000. See <a className="underline" href="https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html">volume specifications</a>.</li>
                <li>• io2 costs $0.065 per IOPS through 32,000 and $0.0455 for the next 32,000 per volume. Snapshots cost extra.</li>
                <li>• <a className="underline" href="https://azure.microsoft.com/en-us/pricing/details/managed-disks/">Azure East US LRS</a> · Premium SSD v2 includes 3,000 IOPS and 125 MB/s. Standard SSD rounds up to the next disk tier and charges $0.002 per 10,000 transactions up to its hourly cap. Assumes one mount.</li>
                <li>• <a className="underline" href="https://cloud.google.com/compute/disks-image-pricing">Google Cloud Iowa</a> · Zonal Persistent Disk prices include I/O. Performance depends on capacity and the VM.</li>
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
              { href: '/calculators/cloud-compare', icon: '⚖️', title: 'Cloud Provider Comparison', desc: 'AWS vs Azure vs GCP across all services' },
              { href: '/calculators/managed-db', icon: '🗃️', title: 'Managed Database Calculator', desc: 'RDS vs Aurora vs PlanetScale vs Neon' },
              { href: '/calculators/ec2-pricing', icon: '💰', title: 'EC2 Pricing Calculator', desc: 'On-Demand vs Reserved vs Spot pricing' },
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
    </div>
  );
}
