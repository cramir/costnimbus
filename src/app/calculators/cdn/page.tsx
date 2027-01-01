'use client';

import { useState } from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { AmountInput } from './amount-input';
import { calculate, cents, DEFAULTS, PRESETS } from './pricing';
import type { Scenario } from './pricing';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const fmt = (value: number) => money.format(cents(value) / 100);
const count = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const faq = [
  ['Is Cloudflare Pro a fixed-price alternative?', 'The Pro subscription costs $25 monthly or $20 per month billed annually. Verify traffic eligibility and any add-ons before comparing the subscription alone.'],
  ['Does a higher cache hit ratio lower my CDN bill?', 'A higher byte hit ratio reduces the load on the origin. These estimates bill client delivery and requests. Origin costs are separate.'],
  ['Why does Fastly need a quote?', 'The public Full Site Delivery table covers up to 20 TB and 200 million requests per region. Beyond either limit, enter a quote for this workload.'],
];

export default function CDNCostCalculator() {
  const [s, set] = useState(DEFAULTS);
  const [hit, setHit] = useState(85);
  const { providers, winners, lowest, highest, needsQuote, base, breakEvenGB, cloudFrontTotal } = calculate(s);
  function workload(values: Partial<Scenario>) {
    set(previous => {
      const next = { ...previous, ...values };
      if (previous.gb !== next.gb || previous.requests !== next.requests || previous.region !== next.region) {
        next.fastlyQuote = null;
        next.proEligible = false;
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'WebApplication',
        name: 'CDN Cost Calculator', url: 'https://costnimbus.com/calculators/cdn/',
        description: 'Estimate monthly and annual CDN charges from regional delivery, requests, plan fees and quotes.',
        applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        creator: { '@type': 'Organization', name: 'Cost Nimbus', url: 'https://costnimbus.com' },
      }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      }) }} />
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        <Breadcrumb items={[{ label: 'Calculators', href: '/calculators' }, { label: 'CDN Cost Calculator' }]} />
        <header className="mb-8 mt-6">
          <span className="inline-block mb-4 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full calc-badge-cyan">
            CDN Cost Calculator
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold mb-4 leading-tight calc-text-primary">
            CloudFront vs Cloudflare vs BunnyCDN
          </h1>
          <p className="text-lg max-w-2xl calc-desc">
            Compare six CDN plans for one region. See how request volume, free usage and minimum charges affect the monthly bill.
          </p>
        </header>

        <div className="grid lg:grid-cols-5 gap-7 items-start">
          <div className="lg:col-span-2 min-w-0 space-y-5">
            <section className="rounded-2xl p-5 calc-panel space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-bold calc-text-primary">Monthly traffic</h2>
                <a href="#cdn-results" className="lg:hidden text-sm underline calc-text-primary">See estimates ↓</a>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map(({label,gb,requests}) => (
                  <button key={label} onClick={() => workload({gb,requests})}
                    aria-pressed={s.gb === gb && s.requests === requests}
                    className="py-2 px-1 rounded-xl text-xs font-semibold calc-bar-bg calc-text-primary aria-pressed:ring-2 ring-purple-500">
                    {label}
                    <span className="block mt-1 font-normal calc-text-secondary">
                      {gb >= 1000 ? gb/1000 + ' TB' : gb + ' GB'} · {requests / 1e6}M
                    </span>
                  </button>
                ))}
              </div>
              <AmountInput label="Monthly bandwidth (GB)" value={s.gb} min={1} max={1_000_000}
                onChange={gb => workload({gb})} />
              <AmountInput label="HTTPS requests per month" value={s.requests} min={100_000} max={100_000_000_000}
                onChange={requests => workload({requests})} />
              <label className="block font-semibold text-sm calc-text-primary">
                Delivery region
                <select className="block w-full rounded-lg mt-2 p-2 calc-panel" value={s.region}
                  onChange={e => workload({region:e.target.value === 'EU' ? 'EU' : 'US'})}>
                  <option value="US">United States</option><option value="EU">Europe</option>
                </select>
              </label>
              <AmountInput label="Cache hit ratio (%)" min={0} max={100} value={hit} onChange={setHit} presets={[50,75,85,95]} />
              <p className="text-sm calc-text-secondary">
                About <strong>{count(s.gb * (100-hit)/100)} GB</strong> fetched from the origin per month.
                This byte hit ratio affects origin load only.
              </p>
            </section>

            <section className="rounded-2xl p-5 calc-panel space-y-4 calc-text-primary text-sm">
              <h2 className="font-bold text-base">Plans and eligibility</h2>
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={s.cloudFrontFree} className="mt-1"
                  onChange={e => workload({cloudFrontFree:e.target.checked})} />
                Apply the CloudFront monthly grant of 1 TB and 10M requests
              </label>
              <label className="block font-semibold">
                Cloudflare Pro billing
                <select className="block w-full rounded-lg mt-2 p-2 calc-panel" value={s.proBilling}
                  onChange={e => workload({proBilling:e.target.value === 'annual' ? 'annual' : 'monthly'})}>
                  <option value="monthly">Monthly · $25/mo</option>
                  <option value="annual">Annual · $240/yr</option>
                </select>
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" checked={s.proEligible} className="mt-1"
                  onChange={e => workload({proEligible:e.target.checked})} />
                My traffic qualifies for Cloudflare Pro at the base fee without paid add-ons
              </label>
              {needsQuote && <label className="block font-semibold">
                Fastly all-in quote (USD/month)
                <input key={[s.region,s.gb,s.requests].join('-')} type="number" min="0.01" step="0.01" max="1000000000"
                  inputMode="decimal" placeholder="Enter quote" defaultValue={s.fastlyQuote ?? ''}
                  className="mt-2 w-full p-2 rounded-lg calc-panel invalid:text-red-500"
                  onChange={({currentTarget: field}) => workload({fastlyQuote:
                    field.validity.valid && field.value ? field.valueAsNumber : null})} />
              </label>}
              <p className="text-xs leading-relaxed calc-text-secondary">
                Changing the traffic volume or region resets the Fastly quote and Cloudflare confirmation.
                Fastly needs a quote above 20 TB or 200M requests.
              </p>
            </section>
          </div>
          <div id="cdn-results" className="lg:col-span-3 min-w-0 scroll-mt-24 space-y-5" role="region" aria-label="Calculation results" aria-live="polite">
            <div className="rounded-2xl p-5 calc-highlight calc-text-primary">
              <p className="text-xs uppercase font-semibold tracking-widest mb-2">Lowest eligible estimate</p>
              <h2 className="text-xl font-bold">{winners.map(p => p.name).join(' · ')}</h2>
              <p className="text-2xl font-bold mt-1 break-words">{fmt(lowest)}<span className="text-sm">/mo</span></p>
              <p className="text-sm mt-2 calc-text-secondary">
                {count(s.gb)} GB · {count(s.requests)} HTTPS requests · {s.region === 'US' ? 'United States' : 'Europe'}
              </p>
              {providers.some(p => p.monthly === null) && <p className="mt-2 text-sm">
                Excluded pending confirmation or quote — {providers.filter(p => p.monthly === null).map(p => p.name).join(', ')}.
              </p>}
              {s.proEligible && <p className="text-sm mt-2">
                {cents(base) < cents(cloudFrontTotal)
                  ? 'The Pro base price is ' + fmt(cloudFrontTotal - base) + ' below CloudFront per month. '
                  : 'The Pro base price does not beat CloudFront at this volume. '}
                {breakEvenGB && 'At constant requests, CloudFront exceeds that fee from ' + count(breakEvenGB) + ' GB, assuming the same eligibility.'}
              </p>}
            </div>

            <section className="rounded-2xl p-5 calc-panel space-y-5">
              <h2 className="font-bold calc-text-primary">Monthly delivery costs</h2>
              {providers.map(p => (
                <div key={p.id} data-provider={p.id}>
                  <div className="flex flex-wrap gap-2 justify-between text-sm font-semibold calc-text-primary">
                    <span>{p.name}{winners.includes(p) && ' · Lowest'}</span>
                    <span>{p.monthly !== null ? fmt(p.monthly) + '/mo' : p.id === 'cloudflare' ? fmt(base) + ' base only' : 'Quote needed'}</span>
                  </div>
                  {p.monthly !== null && <div className="my-2 h-2.5 rounded-full calc-bar-bg">
                    <div className="h-full rounded-full" style={{width: (highest > 0 ? p.monthly / highest * 100 : 0) + '%', background:p.color}} />
                  </div>}
                  <p className="mt-1 text-xs leading-relaxed calc-text-secondary">
                    {p.note}
                    {p.id === 'frontDoor' && (s.gb > 150_000 || s.requests > 250_000_000) &&
                      ' This volume uses the Azure Retail Prices API estimate. Microsoft asks customers to confirm high-volume pricing with sales.'}
                  </p>
                </div>
              ))}
            </section>

            <section className="rounded-2xl p-5 calc-panel text-sm calc-text-primary">
              <h2 className="font-bold mb-3 text-base">Cost breakdown and annual projection</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right whitespace-nowrap">
                  <thead><tr>{['Provider','Data','Requests','Base or top-up','Monthly','Annual'].map(h =>
                    <th key={h} className="py-3 px-2">{h}</th>)}</tr></thead>
                  <tbody>{providers.map(p => (
                    <tr key={p.id} className="calc-border-row">
                      <th scope="row" className="py-3 text-left">{p.name}</th>
                      {p.monthly === null ? <td colSpan={5}>{p.id === 'fastly' ? 'Quote needed' : 'Confirm eligibility'}</td> :
                        <>
                          {p.id === 'fastly' && needsQuote ? <td colSpan={3}>All-in quote</td> :
                            [p.bandwidth,p.request,p.fee].map((cost,i) => <td key={i} className="px-2">{fmt(cost)}</td>)}
                          <td className="px-2 font-bold">{fmt(p.monthly)}</td><td className="px-2">{fmt(p.monthly*12)}</td>
                        </>}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <p className="mt-2 text-xs calc-text-secondary">USD at constant usage. Minimums add only the shortfall. Annual totals use unrounded monthly estimates.</p>
            </section>

            <section className="rounded-2xl p-5 calc-panel space-y-3 text-sm calc-text-secondary">
              <h2 className="font-bold text-base calc-text-primary">Choosing a plan</h2>
              {faq.map(([question,answer]) => <details key={question}>
                <summary className="font-semibold cursor-pointer calc-text-primary">{question}</summary><p className="mt-2">{answer}</p>
              </details>)}
              <details>
                <summary className="font-semibold cursor-pointer calc-text-primary">Pricing sources and assumptions</summary>
                <div className="mt-3 space-y-3 leading-relaxed [&_a]:underline">
                  <p>January 2027 list rates for one region and HTTPS GET or HEAD requests. Excludes taxes, origin charges, edge compute, optional security and support.</p>
                  <p><a href="https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/">CloudFront</a> uses the pay-as-you-go schedule and region-specific HTTPS rates. The estimate deducts the unused 1 TB grant as 1,024 GB before applying paid tiers.</p>
                  <p><a href="https://azure.microsoft.com/en-us/pricing/details/frontdoor/">Front Door Standard</a> uses the full precision of <a href="https://prices.azure.com/api/retail/prices?$filter=serviceName%20eq%20%27Azure%20Front%20Door%20Service%27">Azure Retail Prices</a> for Zone 1 or 6. Assumes a full month and no chargeable traffic to the origin. Confirm rates above 150 TB or 250M requests.</p>
                  <p><a href="https://www.cloudflare.com/plans/">Cloudflare Pro</a> is an optional comparison for eligible sites. Confirm content and service terms with the provider.</p>
                  <p><a href="https://www.fastly.com/pricing">Fastly</a> includes 100 GB and 1M requests. Check any minimum in your contract. Presets and non-AWS tiers use 1,000 GB per TB.</p>
                  <p><a href="https://bunny.net/pricing/cdn/">Bunny Standard</a> and <a href="https://www.keycdn.com/pricing">KeyCDN</a> use Europe and North America pricing with no request charges. Ask for volume terms above 100 TB.</p>
                  <p>For cacheable assets, measure compressed payloads and tune expiration times. Private responses need separate caching rules.</p>
                </div>
              </details>
            </section>
            <NewsletterCard headline="CDN pricing in context" description="Get practical guides to traffic costs and cloud pricing." />
          </div>
        </div>

        {/* Related */}
        <section className="mt-16 pt-10 calc-border-top">
          <h2 className="text-lg font-bold mb-5 calc-related-heading">
            Related Calculators
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { href: '/calculators/storage', icon: '🗄️', title: 'S3 vs R2 vs Backblaze', desc: 'Compare object storage costs and egress fees' },
              { href: '/calculators/cloud-compare', icon: '⚖️', title: 'Cloud Provider Comparison', desc: 'AWS vs Azure vs GCP across all services' },
              { href: '/calculators/serverless', icon: '⚡', title: 'Serverless Calculator', desc: 'Lambda vs Azure Functions vs GCP vs CF Workers' },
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
