'use client';

import { useState } from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { calculate, DEFAULTS, ranges, RATES, sizes, update, type Engine, type Inputs, type Instance, type Vitess } from './pricing';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = (amount: number) => currency.format(amount);
const faq = [
  ['How does I/O affect the estimate?',
    'RDS gp2 has no separate charge per request. Aurora Standard bills storage I/O across the cluster. Use billed requests from your workload, since one SQL query can generate many storage operations.'],
  ['How does high availability affect the bill?',
    'RDS Multi-AZ includes a dedicated standby. Each additional Single-AZ read replica pays for compute and its own gp2 storage. Aurora readers share storage. For failover, we place one reader in another zone and add one only if the requested reader count is zero.'],
  ['Can I compare database sizes directly?',
    'A provisioned instance, an Aurora capacity unit and a Neon compute unit measure different resources. Enter observed average capacity for each service and check throughput and failover requirements before comparing budgets.'],
  ['Why does PlanetScale need a quote?',
    'The Vitess cluster price covers a primary and two replicas. Enter the monthly storage charge across all three nodes from the PlanetScale calculator. Changing storage or cluster size clears this charge.'],
];

const schema = [
  {
    '@context': 'https://schema.org', '@type': 'WebApplication',
    name: 'Managed Database Cost Calculator',
    description: 'Estimate monthly RDS and Aurora costs by engine, plus separate Neon Scale and PlanetScale Vitess scenarios.',
    url: 'https://costnimbus.com/calculators/managed-db/',
    applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    creator: { '@type': 'Organization', name: 'Cost Nimbus', url: 'https://costnimbus.com' },
  },
  {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
  },
];

function Slider({ field, input, change }: {
  field: keyof typeof ranges;
  input: Inputs;
  change: (value: Partial<Inputs>) => void;
}) {
  const { min, max, step, unit, label } = ranges[field];
  const display = (n: number) => n.toLocaleString('en-US') + unit;
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
        <label htmlFor={field}>{label}</label>
        <output htmlFor={field} className="calc-text-purple font-mono">{display(input[field])}</output>
      </div>
      <input id={field} type="range" min={min} max={max} step={step} value={input[field]}
        aria-valuetext={display(input[field])} className="mt-3 w-full accent-purple-500 cursor-pointer"
        onChange={e => change({ [field]: e.currentTarget.valueAsNumber })} />
      <div className="flex justify-between text-xs calc-text-muted">
        <span>{display(min)}</span><span>{display(max)}</span>
      </div>
    </div>
  );
}

export default function ManagedDBCalculator() {
  const [input, setInput] = useState(DEFAULTS);
  const [breakdown, setBreakdown] = useState(false);
  const change = (patch: Partial<Inputs>) => setInput(prev => update(prev, patch));
  const { engine, instance, ha, replicas, cluster, storageQuote, storage, hours, acu, cu, io } = input;
  const rates = RATES[engine][instance];
  const mode = ha ? 'multi' : 'single';
  const { rds, readers, provisioned, serverless, neon, vitess, cluster: base } = calculate(input);
  const aurora = RATES.standard;
  const auroraClass = engine === 'MySQL' ? 'MySQL 3.x' : 'PostgreSQL 17.4+';
  const providers = [
    {
      name: 'Amazon RDS', color: '#f97316', cost: rds,
      note: engine + ' · ' + instance + ' · ' + (ha ? 'Multi-AZ' : 'Single-AZ') + ' · ' + replicas + ' read replicas',
      compute: (ha ? 'Writer + standby' : 'Writer') + ' · $' + rates[mode] + '/h × ' + hours + ' h',
      readers: 'Single-AZ readers · ' + replicas + ' × $' + rates.single + '/h × ' + hours + ' h',
      storage: 'gp2 · ' + storage + ' GB × ($' + RATES.gp2[mode] + ' + ' + replicas + ' × $' + RATES.gp2.single + ')',
    },
    {
      name: 'Aurora Provisioned', color: '#a855f7', cost: provisioned,
      note: provisioned ? auroraClass + ' · ' + instance + ' · ' + readers + ' readers'
        : instance + ' is unavailable for Aurora ' + auroraClass + '. Select db.t3.medium or a listed r6g class.',
      compute: 'Writer · $' + rates.aurora + '/h × ' + hours + ' h',
      readers: 'Readers · ' + readers + ' × $' + rates.aurora + '/h × ' + hours + ' h',
      storage: 'Shared · ' + storage + ' GB × $' + aurora.storage,
      io: true,
    },
    {
      name: 'Aurora Serverless v2', color: '#8b5cf6', cost: serverless,
      note: auroraClass + ' · ' + acu + ' ACU per node · ' + readers + ' readers',
      compute: 'Writer · ' + acu * hours + ' ACU-h × $' + aurora.acuHour,
      readers: 'Readers · ' + readers + ' × ' + acu * hours + ' ACU-h × $' + aurora.acuHour,
      storage: 'Shared · ' + storage + ' GB × $' + aurora.storage,
      io: true,
    },
    {
      name: 'Neon Scale', color: '#00b4cf', cost: neon,
      note: 'PostgreSQL · ' + cu + ' CU per compute · ' + replicas + ' read replicas',
      compute: 'Primary · ' + cu * hours + ' CU-h × $' + RATES.scale.cuHour,
      readers: 'Readers · ' + replicas + ' × ' + cu * hours + ' CU-h × $' + RATES.scale.cuHour,
      storage: 'Shared · ' + storage + ' GB × $' + RATES.scale.storage,
    },
    {
      name: 'PlanetScale Vitess', color: '#22c55e', cost: vitess,
      note: 'MySQL · ' + cluster + ' · 2 replicas · ' + money(base) + '/mo cluster' +
        (vitess ? ' plus quoted storage' : ' before storage. Enter a storage quote to total.'),
      compute: cluster + ' cluster · 1 primary + 2 replicas',
      storage: 'Quoted monthly storage across all nodes',
    },
  ];
  const max = Math.max(...providers.map(p => p.cost?.total ?? 0));
  const slider = (field: keyof typeof ranges) => <Slider field={field} input={input} change={change} />;
  const heading = 'text-sm font-bold uppercase tracking-widest calc-text-purple';
  const panel = 'rounded-2xl p-5 sm:p-6 calc-panel space-y-5';
  const select = 'w-full mt-2 p-3 rounded-lg calc-panel calc-text-primary text-sm';

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      {schema.map(data => <script key={data['@type']} type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />)}
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Calculators', href: '/calculators' }, { label: 'Managed Database' }]} />
      </div>
      <header className="max-w-4xl mx-auto px-6 pt-4 pb-8 text-center">
        <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-5 py-2 rounded-full calc-badge-purple">
          Calculator
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 calc-heading-primary">Managed Database Cost Calculator</h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Estimate monthly RDS and Aurora costs for MySQL or PostgreSQL. Size Neon Scale and PlanetScale Vitess separately.
        </p>
        <Link href="/calculators" className="inline-block mt-3 text-xs calc-text-muted hover:underline">← All Calculators</Link>
      </header>
      <div className="max-w-6xl mx-auto px-5 grid lg:grid-cols-[1.2fr_1fr] gap-8">
        <div className="space-y-5 min-w-0">
          <div className="flex flex-wrap gap-2">
            {['Inputs', 'Breakdown'].map((name, idx) => (
              <button key={name} type="button" onClick={() => setBreakdown(idx === 1)}
                aria-pressed={breakdown === (idx === 1)}
                className="px-5 py-2 rounded-lg text-sm font-semibold calc-panel aria-pressed:calc-text-purple aria-pressed:ring-1 aria-pressed:ring-purple-500">
                {name}
              </button>
            ))}
            <button type="button" className="ml-auto calc-text-muted underline text-sm"
              onClick={() => { setInput(DEFAULTS); setBreakdown(false); }}>Reset</button>
          </div>
          {breakdown ? providers.map(p => (
            <section key={p.name} className={panel}>
              <h2 className="text-lg font-bold">{p.name}</h2>
              <p className="text-sm calc-text-secondary">{p.note}</p>
              {p.cost && <dl className="space-y-3 text-sm">
                <Line label={p.compute} amount={p.cost.compute} />
                {p.readers && <Line label={p.readers} amount={p.cost.replicas} />}
                <Line label={p.storage} amount={p.cost.storage} />
                {p.io && <Line label={'Cluster I/O · ' + io + 'M × $' + aurora.ioPerMillion} amount={p.cost.io} />}
                <Line label="Monthly estimate" amount={p.cost.total} />
              </dl>}
            </section>
          )) : <>
            <section className={panel}>
              <h2 className={heading}>Monthly workload</h2>
              {slider('storage')}
              {slider('hours')}
              {slider('replicas')}
              <p className="text-xs leading-relaxed calc-text-muted">
                Use a full month of storage. Enter provisioned GiB for RDS gp2 and assume the same numeric volume
                of billed GB elsewhere. Billed hours and replicas apply to AWS and Neon. Each reader runs the same hours as its writer.
              </p>
            </section>
            <section className={panel}>
              <h2 className={heading}>Amazon RDS &amp; Aurora</h2>
              <label className="block text-sm font-semibold">AWS engine
                <select className={select} value={engine} onChange={e => change({ engine: e.target.value as Engine })}>
                  <option>MySQL</option><option>PostgreSQL</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">Provisioned instance
                <select className={select} value={instance} onChange={e => change({ instance: e.target.value as Instance })}>
                  {(Object.keys(sizes) as Instance[]).map(id =>
                    <option key={id} value={id}>{id} · {sizes[id]} · RDS {'$' + RATES[engine][id][mode]}/h</option>)}
                </select>
              </label>
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={ha} onChange={e => change({ ha: e.target.checked })} className="accent-purple-500 w-5 h-5" />
                Multi-AZ failover for AWS
              </label>
              <p className="text-xs calc-text-muted">
                Adds a standby for RDS. Aurora uses a reader in another zone and adds one if needed.
                Verify class and version availability before provisioning.
              </p>
              {slider('io')}
              {slider('acu')}
              <p className="text-xs calc-text-muted">Both Aurora scenarios use Standard storage. ACUs apply to Serverless v2 only.</p>
            </section>
            <section className={panel}>
              <h2 className={heading}>Neon Scale · PostgreSQL</h2>
              {slider('cu')}
              <p className="text-xs calc-text-muted">
                Use average capacity while running. One CU represents about 4 GB RAM. Scale bills compute and storage by usage.
              </p>
            </section>
            <section className={panel}>
              <h2 className={heading}>PlanetScale Vitess · MySQL</h2>
              <label className="block text-sm font-semibold">Full-month x86-64 cluster
                <select className={select} value={cluster} onChange={e => change({ cluster: e.target.value as Vitess })}>
                  {Object.entries(RATES.vitess).map(([id, spec]) =>
                    <option key={id} value={id}>{id} · {spec.cpu} vCPU / {spec.ram} GiB · {money(spec.monthly)}</option>)}
                </select>
              </label>
              <p className="text-xs leading-relaxed calc-text-muted">
                One non-metal primary and two replicas. Use the <a href="https://planetscale.com/pricing?engine=vitess" className="underline">PlanetScale calculator</a> for
                the storage charge on {storage} GB. Enter only that charge, including all copies.
              </p>
              <label className="block text-sm font-semibold">Monthly storage quote (USD)
                <input className={select} inputMode="decimal" placeholder="Quote needed" value={storageQuote}
                  aria-invalid={!!storageQuote && !vitess} onChange={e => change({ storageQuote: e.target.value })} />
              </label>
              {storageQuote && !vitess && <p role="alert" className="text-sm calc-text-secondary">Enter a non-negative USD amount up to 999999999.99 without symbols or commas.</p>}
            </section>
          </>}
        </div>
        <aside className="min-w-0 space-y-5 lg:self-start lg:sticky lg:top-24">
          <section className={panel} aria-live="polite" role="region" aria-label="Calculation results">
            <h2 className={heading}>Monthly estimates · USD</h2>
            {providers.map(p => (
              <div key={p.name}>
                <div className="flex justify-between gap-2 items-baseline flex-wrap font-bold">
                  <h3>{p.name}</h3>
                  <span className="font-mono">{p.cost ? money(p.cost.total) : p.name === 'PlanetScale Vitess' ? 'Quote needed' : 'Unavailable'}</span>
                </div>
                {p.cost && <div className="h-1.5 my-2 rounded-full bg-slate-500/10">
                  <div className="h-full rounded-full transition-all" style={{ background: p.color, width: p.cost.total / max * 100 + '%' }} />
                </div>}
                <div className="flex justify-between gap-2 mt-1 text-xs calc-text-secondary">
                  <span>{p.note}</span>
                  {p.cost && <span className="text-right whitespace-nowrap">{money(p.cost.total * 12)}/yr</span>}
                </div>
              </div>
            ))}
            <p className="text-xs leading-relaxed calc-text-muted">
              Annual estimates repeat this month 12 times. Each service has different capacity and availability assumptions.
              Check performance and engine compatibility before choosing.
            </p>
          </section>
          <section className={panel}>
            <h2 className={heading}>Scope and sources</h2>
            <p className="text-sm leading-relaxed calc-text-secondary">
              Rates checked January 1, 2027. AWS on-demand and Vitess in us-east-1, plus Neon Scale list prices.
              Excludes data transfer, backups, history, branches, extra routing, CPU credits, support, discounts and taxes.
            </p>
            <div className="flex flex-wrap gap-4 text-xs underline calc-text-secondary">
              <a href="https://aws.amazon.com/rds/pricing/">RDS</a>
              <a href="https://aws.amazon.com/rds/aurora/pricing/">Aurora</a>
              <a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Concepts.DBInstanceClass.SupportAurora.html">Supported classes</a>
              <a href="https://neon.com/pricing">Neon</a>
              <a href="https://planetscale.com/pricing.md">Vitess</a>
            </div>
          </section>
        </aside>
      </div>
      <section className="max-w-3xl mx-auto mt-12 px-5 space-y-4">
        <h2 className="text-xl font-bold">Frequently asked questions</h2>
        {faq.map(([question, answer]) => <details key={question} className="rounded-xl p-4 calc-panel">
          <summary className="font-semibold cursor-pointer">{question}</summary>
          <p className="text-sm mt-3 calc-text-secondary">{answer}</p>
        </details>)}
        <NewsletterCard headline="Get more cost breakdowns" description="FinOps guides for cloud budgets and architecture decisions." />
      </section>
    </div>
  );
}

function Line({ label, amount }: { label: string; amount: number }) {
  return <div className="flex justify-between gap-3 calc-border-row py-1">
    <dt className="calc-text-secondary">{label}</dt><dd className="font-mono">{money(amount)}</dd>
  </div>;
}
