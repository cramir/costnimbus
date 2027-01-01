import calculators from '@/lib/calculators.json';
import Link from 'next/link';
import type { Metadata } from 'next';
import NewsletterCard from '@/components/newsletter-card';

export const metadata: Metadata = {
  title: 'Cloud Cost Calculators',
  description: 'Free interactive calculators for AWS, cloud storage, SIEM, and more. Real numbers, no fluff.',
  alternates: {
    canonical: '/calculators/',
  },
};

export default function CalculatorsPage() {
  return (
    <div className="min-h-screen pt-28 pb-20 calc-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Cloud Cost Calculators",
          "description": "Free interactive calculators for AWS, cloud storage, SIEM, and more. Real numbers, no fluff.",
          "url": "https://costnimbus.com/calculators",
          "creator": {
            "@type": "Organization",
            "name": "Cost Nimbus",
            "url": "https://costnimbus.com"
          },
          "hasPart": calculators.map((c) => ({
            "@type": "WebApplication",
            "name": c.title,
            "description": c.description,
            "url": `https://costnimbus.com${c.href}`,
            "applicationCategory": "FinanceApplication",
            "operatingSystem": "Web",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "USD"
            }
          }))
        }) }}
      />
      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 pt-10 pb-12 text-center">
        <span className="inline-block mb-4 text-xs font-bold uppercase tracking-[0.2em] px-5 py-2 rounded-full calc-badge-cyan">
          Free Tools
        </span>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight mb-5"
          style={{
            fontFamily: 'var(--font-space-grotesk)',
            background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--accent-cyan) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          Cloud Cost Calculators
        </h1>
        <p className="text-lg max-w-2xl mx-auto calc-hero-subtitle">
          Enter your usage to compare monthly estimates. Check the region, service tier and billing assumptions before choosing a plan.
        </p>
      </section>

      {/* Calculator Cards */}
      <section className="max-w-5xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-6">
          {calculators.map((c) => (
            <CalculatorCard key={c.href} {...c} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-6 mt-20">
        <NewsletterCard
          size="md"
          headline="Want more calculators?"
          description="We ship new tools every week. Subscribe to get early access."
        />
      </section>
    </div>
  );
}

function CalculatorCard({
  href, title, description, icon, badge, badgeColor, savings, tags, disabled,
}: {
  href: string; title: string; description: string; icon: string;
  badge: string; badgeColor: string; savings: string; tags: string[]; disabled?: boolean;
}) {
  const Inner = (
    <div className="rounded-2xl p-6 h-full flex flex-col transition-all duration-300 group-hover:shadow-lg"
      style={{ background: 'var(--bg-card)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <span className="text-4xl">{icon}</span>
        <span className="text-xs font-bold px-3 py-1 rounded-full"
          style={{
            background: disabled ? 'rgba(255,255,255,0.05)' : `${badgeColor}15`,
            color: badgeColor,
            border: `1px solid ${badgeColor}40`,
          }}>
          {badge}
        </span>
      </div>

      {/* Title */}
      <h2 className="text-xl font-bold mb-3 group-hover:text-cyan-400 transition-colors"
        style={{ fontFamily: 'var(--font-space-grotesk)', color: disabled ? 'var(--text-muted)' : 'var(--text-primary)' }}>
        {title}
      </h2>

      {/* Description */}
      <p className="text-sm leading-relaxed mb-4 flex-1 calc-text-secondary">
        {description}
      </p>

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {tags.map(t => (
          <span key={t} className="text-[10px] px-2.5 py-1 rounded-full font-semibold"
            style={{ background: 'rgba(0,212,255,0.06)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}>
            {t}
          </span>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 calc-border-top">
        <span className="text-xs font-semibold" style={{ color: disabled ? 'var(--text-muted)' : '#4ade80' }}>
          {savings}
        </span>
        {!disabled && (
          <span className="text-xs flex items-center gap-1.5 font-semibold transition-all group-hover:gap-2.5 calc-text-cyan">
            Open Calculator
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        )}
      </div>
    </div>
  );

  if (disabled) {
    return (
      <div className="rounded-2xl p-[1px] opacity-50" style={{ background: 'var(--border-subtle)' }}>
        {Inner}
      </div>
    );
  }

  return (
    <Link href={href} className="group rounded-2xl p-[1px] block transition-all duration-300 hover:-translate-y-1"
      style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.25), rgba(168,85,247,0.25))' }}>
      {Inner}
    </Link>
  );
}
