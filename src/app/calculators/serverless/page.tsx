'use client';

import { useState } from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { AmountInput } from '../cdn/amount-input';
import { calculate, cents, DEFAULTS } from './pricing';
import type { Scenario } from './pricing';

const money = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const fmt = (value: number) => money.format(cents(value) / 100);
const faq = [
  ['Why do active CPU time and duration differ?', 'Duration includes elapsed time waiting on a database or network. Workers Paid and Vercel charge CPU time only while the processor is active. Vercel also charges for provisioned memory during the wait.'],
  ['How does the free usage setting work?', 'Apply the full monthly allowances for Lambda, Azure Consumption and Cloud Run if still available. Workers Paid and Vercel Pro have separate subscriptions with included usage or credits.'],
  ['Why are some providers excluded?', 'Workers supports 128 MB per isolate and Azure Consumption supports up to 1,536 MB. Check your workload against those limits before comparing prices.'],
];

export default function ServerlessCostCalculator() {
  const [s, set] = useState(DEFAULTS);
  const [breakdown, showBreakdown] = useState(false);
  const {providers, lowest, winners, highest, x86, arm} = calculate(s);
  function workload(values: Partial<Scenario>) {
    set(previous => {
      const next = { ...previous, ...values };
      next.activeMs = Math.min(next.activeMs, next.durationMs);
      return next;
    });
  }

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'WebApplication',
        name: 'Serverless Cost Calculator', url: 'https://costnimbus.com/calculators/serverless/',
        description: 'Compare monthly and annual serverless compute costs, grants and subscriptions across five providers.',
        applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        creator: { '@type': 'Organization', name: 'Cost Nimbus', url: 'https://costnimbus.com' },
      }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      }) }} />
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        <Breadcrumb items={[{ label: 'Calculators', href: '/calculators' }, { label: 'Serverless Cost Calculator' }]} />
        <header className="mb-8 mt-6">
          <span className="inline-block mb-4 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full calc-badge-cyan">
            Serverless Cost Calculator
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold mb-4 leading-tight calc-text-primary">
            Lambda vs Azure Functions vs Cloud Run
          </h1>
          <p className="text-lg max-w-2xl calc-desc">
            Compare five serverless platforms. Adjust the time your code spends running and waiting to see how each provider bills the same workload.
          </p>
        </header>

        <div className="grid lg:grid-cols-5 gap-7 items-start">
          <section className="lg:col-span-2 min-w-0 space-y-5 rounded-2xl p-5 calc-panel">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="font-bold calc-text-primary">Monthly workload</h2>
              <a href="#serverless-results" className="lg:hidden text-sm underline calc-text-primary">See estimates ↓</a>
            </div>
            <div className="flex gap-2">
              {['Inputs','Breakdown'].map((label,i) => (
                <button key={label} aria-pressed={breakdown === (i === 1)} onClick={() => showBreakdown(i === 1)}
                  className="grow py-2 px-1 rounded-xl text-sm font-semibold calc-bar-bg calc-text-primary aria-pressed:ring-2 ring-purple-500">
                  {label}
                </button>
              ))}
            </div>
            {breakdown ? <div className="space-y-5 text-sm calc-text-primary">
              <p className="text-xs calc-text-secondary">Monthly USD at current inputs. Components round separately.</p>
              {providers.filter(p => !p.excluded).map(p => (
                <div key={p.id}>
                  <h3 className="font-bold mb-1">{p.name}</h3>
                  <dl>{[...p.breakdown, ['Total',p.total] as [string,number]].map(([label, amount]) => (
                    <div key={label} className="flex justify-between gap-2 flex-wrap py-1 calc-border-row last:font-bold">
                      <dt>{label}</dt><dd className="font-mono">{fmt(amount)}</dd>
                    </div>
                  ))}</dl>
                </div>
              ))}
            </div> : <>
              <AmountInput label="Requests per month" value={s.requests} min={100_000} max={5_000_000_000}
                onChange={requests => workload({requests})} presets={[1e6,10e6,100e6,1e9]} />
              <AmountInput label="Duration per request (ms)" value={s.durationMs} min={1} max={15_000}
                onChange={durationMs => workload({durationMs})} presets={[50,250,1000,5000]} />
              <AmountInput label="Active CPU per request (ms)" value={s.activeMs} min={0} max={s.durationMs} step={0.01}
                onChange={activeMs => workload({activeMs})} />
              <p className="text-xs leading-relaxed calc-text-secondary">
                Workers and Vercel use active CPU time. Replace the 7 ms example with your measurements.
                We assume a single thread, so shortening duration also caps active CPU time.
              </p>
              <AmountInput label="Memory required (MB)" value={s.memoryMB} min={128} max={4096}
                onChange={memoryMB => workload({memoryMB})} presets={[128,512,1024,1536,2048,4096]} />
              <fieldset className="text-sm calc-text-primary">
                <legend className="mb-2 font-semibold">Lambda architecture</legend>
                <div className="flex gap-4 flex-wrap">{(['x86','arm'] as const).map(arch => (
                  <label key={arch} className="flex gap-2">
                    <input type="radio" name="architecture" checked={arch === s.arch} onChange={() => workload({arch})}/>
                    {arch === 'arm' ? 'arm64' : 'x86_64'}
                  </label>
                ))}</div>
              </fieldset>
              <fieldset className="text-sm calc-text-primary">
                <legend className="mb-2 font-semibold">Cloud Run CPU allocation</legend>
                <div className="flex gap-4 flex-wrap">{([1,2] as const).map(vCPU => (
                  <label key={vCPU} className="flex gap-2">
                    <input type="radio" name="vcpu" checked={vCPU === s.vCPU} onChange={() => workload({vCPU})}/>
                    {vCPU} vCPU
                  </label>
                ))}</div>
              </fieldset>
              <label className="flex items-start gap-2 text-sm calc-text-primary">
                <input type="checkbox" className="mt-1" checked={s.includeFree} onChange={e => workload({includeFree:e.target.checked})}/>
                Apply unused monthly grants for Lambda, Azure Functions and Cloud Run
              </label>
            </>}
          </section>
          <div id="serverless-results" className="lg:col-span-3 min-w-0 scroll-mt-24 space-y-5" role="region" aria-label="Calculation results" aria-live="polite">
            <div className="rounded-2xl p-5 calc-highlight calc-text-primary">
              <p className="text-xs uppercase font-semibold tracking-widest mb-2">Lowest eligible estimate</p>
              <h2 className="text-xl font-bold">{winners.map(p => p.name).join(' · ')}</h2>
              <p className="text-2xl font-bold mt-1 break-words">{fmt(lowest)}<span className="text-sm">/mo</span></p>
              <p className="text-sm mt-2 calc-text-secondary">
                {s.requests.toLocaleString('en-US')} requests · {s.durationMs} ms duration · {s.activeMs} ms active CPU · {s.memoryMB} MB
              </p>
              {providers.some(p => p.excluded) && <p className="mt-2 text-sm">
                Over the memory limit — {providers.filter(p => p.excluded).map(p => p.name).join(', ')}.
              </p>}
            </div>

            <section className="rounded-2xl p-5 calc-panel space-y-5">
              <h2 className="font-bold calc-text-primary">Monthly costs and annual projection</h2>
              {providers.map(p => (
                <div key={p.id} data-provider={p.id}>
                  <div className="flex flex-wrap gap-2 justify-between text-sm font-semibold calc-text-primary">
                    <span>{p.name}{winners.includes(p) && ' · Lowest'}</span>
                    <span>{p.excluded ? 'Excluded' : fmt(p.total) + '/mo'}</span>
                  </div>
                  {!p.excluded && <>
                    <div className="my-2 h-2.5 rounded-full calc-bar-bg">
                      <div className="h-full rounded-full" style={{width:(highest > 0 ? p.total / highest * 100 : 0) + '%', background:p.color}} />
                    </div>
                    <p className="text-right text-xs font-semibold calc-text-secondary">{fmt(p.total*12)}/yr</p>
                  </>}
                  <p className="mt-1 text-xs leading-relaxed calc-text-secondary">{p.note}</p>
                </div>
              ))}
              <p className="text-xs calc-text-secondary">Annual USD assumes constant usage for 12 months, before rounding. Select Breakdown for individual charges.</p>
            </section>
            <section className="rounded-2xl p-5 calc-panel space-y-2 text-sm calc-text-secondary">
              <h2 className="font-bold text-base calc-text-primary">Lambda architecture</h2>
              <p>At the same duration, x86_64 costs {fmt(x86.total)}/mo and arm64 costs {fmt(arm.total)}/mo.
                {cents(x86.total) > cents(arm.total) && ' The monthly difference is ' + fmt((cents(x86.total)-cents(arm.total))/100) + '.'}
                {' '}Benchmark both before switching.</p>
            </section>
            <section className="rounded-2xl p-5 calc-panel space-y-3 text-sm calc-text-secondary">
              <h2 className="font-bold text-base calc-text-primary">How the estimates work</h2>
              {faq.map(([question,answer]) => <details key={question}>
                <summary className="font-semibold cursor-pointer calc-text-primary">{question}</summary><p className="mt-2">{answer}</p>
              </details>)}
              <details>
                <summary className="font-semibold cursor-pointer calc-text-primary">Pricing sources and assumptions</summary>
                <div className="mt-3 space-y-3 leading-relaxed [&_a]:underline">
                  <p>January 2027 on-demand prices. Assumes identical requests, one at a time per instance, 1,024 MB per GB and no other account usage. Add startup and retry time to your inputs. Network, storage, gateway fees, taxes and provisioned capacity are extra.</p>
                  <p><a href="https://aws.amazon.com/lambda/pricing/">Lambda</a> uses 1 ms billing and architecture-specific volume tiers. <a href="https://azure.microsoft.com/en-us/pricing/details/functions/">Azure Consumption</a> rounds memory up in 128 MB blocks with a 100 ms minimum. Each grants 1M requests and 400,000 GB-s monthly.</p>
                  <p><a href="https://cloud.google.com/run/pricing">Cloud Run</a> uses second-generation request billing with a <a href="https://docs.cloud.google.com/run/docs/configuring/services/memory-limits">512 MiB minimum</a>. Its monthly grant covers 2M requests, 180,000 vCPU-s and 360,000 GiB-s at Tier 1 rates.</p>
                  <p><a href="https://developers.cloudflare.com/workers/platform/pricing/">Workers Paid</a> starts at $5/month. Check your <a href="https://developers.cloudflare.com/workers/platform/limits/">configured CPU and isolate limits</a>. Free plan allowances are separate.</p>
                  <p><a href="https://vercel.com/docs/plans/pro-plan">Vercel Pro</a> includes one deploying seat for $20/month. We apply the full usage credit to <a href="https://vercel.com/docs/functions/usage-and-pricing">invocations, active CPU and memory</a>, assuming <a href="https://vercel.com/docs/functions/configuring-functions/memory">2 GB Standard or 4 GB Performance</a>. Concurrent requests sharing an instance can lower memory costs.</p>
                </div>
              </details>
            </section>
            <NewsletterCard headline="Serverless pricing in context" description="Get practical guides to compute costs and cloud pricing." />
          </div>
        </div>
        {/* Related calculators */}
        <section className="mt-16 pt-10 calc-border-top">
          <h2 className="text-lg font-bold mb-5 calc-related-heading">
            Related Calculators
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { href: '/calculators/cloud-compare', icon: '⚖️', title: 'Cloud Provider Comparison', desc: 'AWS vs Azure vs GCP for compute, storage & egress' },
              { href: '/calculators/managed-db', icon: '🗃️', title: 'Managed Database Calculator', desc: 'RDS vs Aurora vs PlanetScale vs Neon' },
              { href: '/calculators/nat-gateway', icon: '🔀', title: 'NAT Gateway Calculator', desc: 'Compare NAT and VPC endpoint charges' },
            ].map(r => (
              <Link key={r.href} href={r.href}
                className="group rounded-xl p-4 flex items-start gap-3 transition-all hover:-translate-y-0.5 calc-panel">
                <span className="text-2xl">{r.icon}</span>
                <div>
                  <div className="text-sm font-semibold mb-0.5 group-hover:text-cyan-400 transition-colors calc-text-primary">{r.title}</div>
                  <div className="text-xs calc-text-secondary">{r.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
