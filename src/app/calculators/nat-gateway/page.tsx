'use client';

import { useState } from 'react';
import Breadcrumb from '@/components/breadcrumb';
import NewsletterCard from '@/components/newsletter-card';
import { estimateNatCosts, NAT_PRICE_PER_GB, NAT_PRICE_PER_HOUR } from './pricing';

export default function NatGatewayCalculator() {
  const [dataGB, setDataGB] = useState(10000);
  const [azCount, setAzCount] = useState(3);
  const [hoursMonth, setHoursMonth] = useState(730);
  const [s3Traffic, setS3Traffic] = useState(60);    // % going to S3
  const [dynTraffic, setDynTraffic] = useState(15);  // % going to DynamoDB
  const [otherEndpointTraffic, setOtherEndpointTraffic] = useState(10); // % to other services

  const [hoursInput, setHoursInput] = useState('');
  const input = hoursInput.trim();
  const results = estimateNatCosts({
    dataGB, azCount, hoursMonth, s3Traffic, dynTraffic, otherEndpointTraffic,
    remainingGatewayHours: input === '' ? null : /^\d+$/.test(input) ? Number(input) : NaN,
  });
  const { savings, savingsPercent, hoursError } = results;
  const increase = savings !== null && savings < 0;

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const fmt = (n: number) => currency.format(n);
  const fmtK = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : fmt(n);

  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "NAT Gateway Cost Calculator",
          "description": "Compare NAT Gateway costs before and after moving eligible traffic to AWS VPC endpoints.",
          "url": "https://costnimbus.com/calculators/nat-gateway",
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
              "name": "How much can I save by replacing NAT Gateway with VPC endpoints?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Savings depend on traffic and which gateways stay provisioned. S3 and DynamoDB gateway endpoints are free. Interface endpoints have hourly and per-GB charges, and retained NAT gateways still have hourly charges."
              }
            },
            {
              "@type": "Question",
              "name": "Are VPC gateway endpoints free?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. S3 and DynamoDB gateway endpoints have zero hourly charge and zero data processing fee. They route traffic through AWS's private network instead of through NAT Gateway."
              }
            },
            {
              "@type": "Question",
              "name": "Do I need to keep NAT Gateway after adding VPC endpoints?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Keep NAT for traffic that still needs it. Zero modeled NAT traffic does not remove an hourly charge unless the gateway is actually retired."
              }
            }
          ]
        }) }}
      />
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Calculators', href: '/calculators' }, { label: 'NAT Gateway' }]} />
      </div>
      {/* Hero */}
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
          NAT Gateway Cost Calculator
        </h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Compare NAT Gateway costs before and after moving eligible traffic to VPC endpoints.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-8 items-start">
        {/* Left: Inputs */}
        <div className="space-y-6">
          {/* Current Setup */}
          <div className="rounded-2xl p-[1px]"
            style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.3), rgba(168,85,247,0.3))' }}>
            <div className="rounded-2xl p-8 calc-bg-card">
              <div className="text-xs font-bold uppercase tracking-[0.2em] mb-6 calc-text-cyan">
                Current Setup
              </div>

              <div className="space-y-6">
                <SliderInput
                  label="Data Transfer Through NAT Gateway"
                  unit="GB/month"
                  value={dataGB}
                  min={0} max={100000} step={100}
                  onChange={setDataGB}
                  hint={`${fmt(dataGB * NAT_PRICE_PER_GB)}/mo at $0.045/GB`}
                />
                <SliderInput
                  label="Number of Availability Zones"
                  unit="AZs"
                  value={azCount}
                  min={1} max={6} step={1}
                  onChange={setAzCount}
                  hint={`${fmt(NAT_PRICE_PER_HOUR * azCount * hoursMonth)}/mo fixed cost`}
                />
                <SliderInput
                  label="Hours per Month"
                  unit="hrs"
                  value={hoursMonth}
                  min={1} max={744} step={1}
                  onChange={setHoursMonth}
                  hint="730 = full month (24×30.4)"
                />
              </div>
            </div>
          </div>

          {/* Traffic Breakdown */}
          <div className="rounded-2xl p-[1px] calc-gradient-bar">
            <div className="rounded-2xl p-8 calc-bg-card">
              <div className="text-xs font-bold uppercase tracking-[0.2em] mb-2 calc-text-purple">
                Traffic Breakdown
              </div>
              <p className="text-sm mb-6 calc-text-muted">
                Allocate up to 100% of NAT traffic across services. S3 and DynamoDB gateway endpoints are free.
              </p>

              <div className="space-y-6">
                <SliderInput
                  label="Traffic to Amazon S3"
                  unit="%"
                  value={s3Traffic}
                  min={0} max={100} step={1}
                  onChange={(value) => { setS3Traffic(Math.min(value, 100 - dynTraffic - otherEndpointTraffic)); }}
                  hint="Gateway endpoint → FREE (no data charge)"
                  accentColor="var(--accent-cyan)"
                />
                <SliderInput
                  label="Traffic to DynamoDB"
                  unit="%"
                  value={dynTraffic}
                  min={0} max={100} step={1}
                  onChange={(value) => { setDynTraffic(Math.min(value, 100 - s3Traffic - otherEndpointTraffic)); }}
                  hint="Gateway endpoint → FREE (no data charge)"
                  accentColor="var(--accent-cyan)"
                />
                <SliderInput
                  label="Traffic to Other AWS Services"
                  unit="%"
                  value={otherEndpointTraffic}
                  min={0} max={100} step={1}
                  onChange={(value) => { setOtherEndpointTraffic(Math.min(value, 100 - s3Traffic - dynTraffic)); }}
                  hint="One interface endpoint: $0.01/AZ/hr plus $0.01/GB"
                  accentColor="var(--accent-purple)"
                />
                <div className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="calc-text-muted">Remaining NAT traffic</span>
                    <span className="font-bold calc-text-primary">
                      {results.remainingPct}%
                    </span>
                  </div>
                  <div className="text-xs mt-1 calc-text-muted">
                    NAT processing is $0.045/GB. Hourly charges remain while NAT is provisioned.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6 calc-panel">
            <label htmlFor="nat-hours" className="block text-sm font-semibold calc-text-primary">
              NAT gateway-hours after adding endpoints
            </label>
            <input
              id="nat-hours" type="text" inputMode="numeric" placeholder="Unknown"
              value={hoursInput} onChange={e => setHoursInput(e.target.value)}
              aria-invalid={!!hoursError} aria-describedby="nat-hours-hint nat-hours-error"
              className="mt-2 w-full rounded-lg border p-3 calc-bg-card calc-text-primary"
            />
            <p id="nat-hours-hint" className="mt-2 text-xs calc-text-muted">
              Add the billed hours of all retained gateways, including idle time.
              Keeping all {azCount} for {hoursMonth} hours gives {azCount * hoursMonth} gateway-hours.
              Enter 0 only if all gateways are retired and no traffic needs NAT. Leave blank if unknown.
            </p>
            <p id="nat-hours-error" role="status" className="mt-2 text-sm calc-text-primary">
              {hoursError}
            </p>
          </div>

          {/* Architecture Diagram */}
          <ArchitectureDiagram
            s3Pct={s3Traffic}
            dynPct={dynTraffic}
            otherPct={otherEndpointTraffic}
            remainPct={results.remainingPct}
            natRetired={results.natRetired}
          />
        </div>

        {/* Right: Results */}
        <div className="space-y-6 lg:sticky lg:top-28" aria-live="polite" role="region" aria-label="Calculation results">
          {/* Savings Banner */}
          <div className="rounded-2xl p-8 text-center relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(0,212,255,0.08) 0%, rgba(168,85,247,0.08) 100%)',
              border: '1px solid rgba(0,212,255,0.2)',
            }}>
            <div className="absolute -top-16 -right-16 w-32 h-32 rounded-full opacity-20 blur-3xl" style={{ background: 'var(--accent-cyan)' }} />
            <div className="absolute -bottom-16 -left-16 w-32 h-32 rounded-full opacity-20 blur-3xl" style={{ background: 'var(--accent-purple)' }} />

            <div className="relative">
              <div className="text-xs font-bold uppercase tracking-[0.2em] mb-2 calc-text-muted">
                {increase ? 'Estimated Monthly Increase' : 'Estimated Monthly Savings'}
              </div>
              <div className="text-4xl sm:text-5xl font-extrabold mb-1"
                style={{
                  fontFamily: 'var(--font-space-grotesk)',
                  background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                {savings === null ? 'Unknown' : fmtK(Math.abs(savings))}
              </div>
              {savings === null ? (
                <div className="text-sm calc-text-muted">
                  {hoursError || 'Enter remaining NAT gateway-hours to estimate savings.'}
                </div>
              ) : (
                <>
                  <div className="text-2xl font-bold mb-4 calc-text-primary">
                    {savingsPercent === null ? 'Percentage unavailable'
                      : Math.abs(savingsPercent).toFixed(2) + (increase ? '% increase' : '% reduction')}
                  </div>
                  <div className="text-sm calc-text-muted">
                    {fmtK(Math.abs(savings) * 12)}/year {increase ? 'in additional modeled costs' : 'in modeled savings'}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Before/After */}
          <div className="rounded-2xl overflow-hidden calc-panel">
            <div className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x" style={{ borderColor: 'var(--border-subtle)' }}>
              <CostColumn
                label="Before"
                total={results.currentMonthly}
                rows={[
                  { label: 'NAT hourly', value: results.currentHourCost },
                  { label: 'NAT data', value: results.currentDataCost },
                ]}
                color="#ef4444"
                fmt={fmt}
              />
              <CostColumn
                label="After"
                total={results.optimizedMonthly}
                rows={[
                  { label: 'NAT hourly', value: results.retainedNatHours },
                  { label: 'NAT data', value: results.retainedNatData },
                  { label: 'Interface hourly', value: results.interfaceHours },
                  { label: 'Interface data', value: results.interfaceData },
                ]}
                color="#4ade80"
                fmt={fmt}
              />
            </div>
          </div>

          <p className="text-xs calc-text-muted">
            Illustrative N. Virginia rates. Assumes one NAT gateway per AZ before optimization and, if selected,
            one interface endpoint in each AZ. Excludes transfer and other AWS charges. See{' '}
            <a className="underline" href="https://aws.amazon.com/vpc/pricing/">VPC pricing</a> and{' '}
            <a className="underline" href="https://aws.amazon.com/privatelink/pricing/">PrivateLink pricing</a>.
          </p>

          {/* Savings Bar */}
          <div className="rounded-2xl p-6 calc-panel">
            <div className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
              Traffic Breakdown
            </div>
            <SavingsBar
              s3Pct={s3Traffic} dynPct={dynTraffic}
              otherPct={otherEndpointTraffic}
              remainPct={results.remainingPct}
            />
          </div>

          {/* Steps */}
          <div className="rounded-2xl p-6 calc-panel">
            <div className="text-xs font-bold uppercase tracking-[0.2em] mb-4 calc-text-muted">
              How to Get There
            </div>
            <ol className="space-y-3">
              {[
                { step: '1', text: 'Create S3 + DynamoDB Gateway endpoints (free, 2 min)', color: 'var(--accent-cyan)' },
                { step: '2', text: 'Update route tables in each AZ to point to endpoints', color: 'var(--accent-cyan)' },
                { step: '3', text: 'Deploy Interface endpoints for ECR, Secrets Manager, etc.', color: 'var(--accent-purple)' },
                { step: '4', text: 'Monitor flow logs to confirm traffic shift', color: 'var(--accent-purple)' },
              ].map(({ step, text, color }) => (
                <li key={step} className="flex items-start gap-3 text-sm">
                  <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'rgba(0,212,255,0.1)', color }}>
                    {step}
                  </span>
                  <span className="calc-text-secondary">{text}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* CTA */}
          <NewsletterCTA />
        </div>
      </div>

      {/* Info section */}
      <section className="max-w-4xl mx-auto px-6 mt-16">
        <InfoCards />
      </section>
    </div>
  );
}

/* ─── Sub-components ─── */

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
          style={{ background: 'rgba(0,212,255,0.08)', color: accentColor, border: '1px solid rgba(0,212,255,0.15)' }}>
          {value.toLocaleString()} {unit}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer"
        aria-label={label}
        style={{
          background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${((value - min) / (max - min)) * 100}%, rgba(255,255,255,0.1) ${((value - min) / (max - min)) * 100}%, rgba(255,255,255,0.1) 100%)`,
          accentColor,
        }}
      />
      {hint && <div className="text-xs mt-2 calc-text-muted">{hint}</div>}
    </div>
  );
}

function CostColumn({ label, total, rows, color, fmt }: {
  label: string; total: number | null; rows: { label: string; value: number | null }[]; color: string; fmt: (n: number) => string;
}) {
  return (
    <div className="p-6">
      <div className="text-xs font-bold uppercase tracking-[0.15em] mb-4 calc-text-muted">{label}</div>
      <div className="text-xl sm:text-2xl font-extrabold mb-4" style={{ fontFamily: 'var(--font-space-grotesk)', color }}>
        {total === null ? 'Unknown' : fmt(total)}
        <span className="text-xs font-normal ml-1 calc-text-muted">/mo</span>
      </div>
      <div className="space-y-2">
        {rows.map(({ label: l, value }) => (
          <div key={l} className="flex justify-between text-xs calc-text-muted">
            <span>{l}</span>
            <span className="font-medium calc-text-secondary">{value === null ? 'Unknown' : fmt(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SavingsBar({ s3Pct, dynPct, otherPct, remainPct }: { s3Pct: number; dynPct: number; otherPct: number; remainPct: number }) {
  const items = [
    { label: 'S3 gateway (free)', pct: s3Pct, color: '#4ade80' },
    { label: 'DynamoDB (free)', pct: dynPct, color: '#22d3ee' },
    { label: 'Interface endpoints', pct: otherPct, color: '#a78bfa' },
    { label: 'Remaining NAT', pct: remainPct, color: '#f87171' },
  ];
  return (
    <div>
      <div className="flex rounded-lg overflow-hidden h-4 mb-4">
        {items.map(({ label, pct, color }) => (
          pct > 0 ? <div key={label} style={{ width: `${pct}%`, background: color }} title={`${label}: ${pct}%`} /> : null
        ))}
      </div>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
        {items.map(({ label, pct, color }) => (
          <div key={label} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: color }} />
            <span className="calc-text-muted">{label}</span>
            <span className="ml-auto font-semibold calc-text-secondary">{pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ArchitectureDiagram({ s3Pct, dynPct, otherPct, remainPct, natRetired }: { s3Pct: number; dynPct: number; otherPct: number; remainPct: number; natRetired: boolean }) {
  return (
    <div className="rounded-2xl p-8 calc-panel">
      <div className="text-xs font-bold uppercase tracking-[0.2em] mb-6 calc-text-muted">
        Optimized Architecture
      </div>
      <div className="space-y-3 text-sm font-mono">
        {/* VPC */}
        <div className="rounded-xl p-4 border-2 border-dashed" style={{ borderColor: 'rgba(0,212,255,0.3)' }}>
          <div className="text-xs font-bold mb-3 calc-text-cyan">VPC</div>
          <div className="flex flex-wrap gap-2 mb-3">
            <Tag label="EC2 / Lambda" color="var(--text-secondary)" />
            <Tag label="ECS Tasks" color="var(--text-secondary)" />
          </div>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
            {s3Pct > 0 && <FlowArrow label="→ S3 Gateway" sub="FREE" color="#4ade80" />}
            {dynPct > 0 && <FlowArrow label="→ DynamoDB GW" sub="FREE" color="#4ade80" />}
            {otherPct > 0 && <FlowArrow label="→ Interface EP" sub="$0.01/AZ/hr + $0.01/GB" color="#a78bfa" />}
            {!natRetired && <FlowArrow label="→ NAT Gateway" sub="$0.045/gateway-hour + $0.045/GB" color="#f87171" />}
          </div>
        </div>
        <div className="text-xs text-center calc-text-muted">
          {natRetired ? 'This scenario retires NAT.' :
            `${100 - remainPct}% of data moved off NAT. Provisioned gateways still incur hourly charges.`}
        </div>
      </div>
    </div>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span className="px-3 py-1.5 rounded-lg text-xs font-semibold"
      style={{ background: 'rgba(255,255,255,0.05)', color, border: '1px solid var(--border-subtle)' }}>
      {label}
    </span>
  );
}

function FlowArrow({ label, sub, color }: { label: string; sub: string; color: string }) {
  return (
    <div className="rounded-lg px-3 py-2" style={{ background: `${color}15`, border: `1px solid ${color}40` }}>
      <div className="text-xs font-bold" style={{ color }}>{label}</div>
      <div className="text-[10px] calc-text-muted">{sub}</div>
    </div>
  );
}

function InfoCards() {
  const cards = [
    {
      title: 'Gateway Endpoints Are Free',
      body: 'S3 and DynamoDB support Gateway VPC endpoints at zero cost. Traffic routes through AWS\'s private network — no data processing fee, no per-hour charge. This is the lowest-hanging fruit in AWS networking.',
      icon: '🎯',
    },
    {
      title: 'Interface Endpoints Have Two Charges',
      body: 'PrivateLink Interface endpoints cost $0.01/AZ/hr + $0.01/GB. Compare that to NAT Gateway at $0.045/hr + $0.045/GB. Whether an endpoint saves money depends on usage, AZs, and how many services need endpoints.',
      icon: '📊',
    },
    {
      title: 'NAT Hours Are a Separate Cost',
      body: 'Moving traffic off NAT reduces data processing charges. Hourly charges remain until you actually retire the gateways; confirm that no workloads still depend on them.',
      icon: '🚀',
    },
  ];
  return (
    <div className="grid md:grid-cols-3 gap-6">
      {cards.map(({ title, body, icon }) => (
        <div key={title} className="rounded-2xl p-6 calc-panel">
          <div className="text-3xl mb-4">{icon}</div>
          <h3 className="font-bold mb-3 calc-heading-primary">{title}</h3>
          <p className="text-sm leading-relaxed calc-text-secondary">{body}</p>
        </div>
      ))}
    </div>
  );
}

function NewsletterCTA() {
  return (
    <NewsletterCard
      headline="More cost cuts in your inbox"
      description="Real savings tactics from engineers who've done it."
    />
  );
}
