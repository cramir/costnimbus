import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CDN Cost Calculator — CloudFront vs Cloudflare vs BunnyCDN vs Fastly',
  description: 'Compare six CDN plans across US and European delivery, monthly grants, volume tiers, account minimums and custom quotes.',
  keywords: 'CDN cost calculator, CloudFront pricing, Cloudflare vs CloudFront, BunnyCDN pricing, Fastly cost, CDN comparison, Azure CDN pricing',
  alternates: {
    canonical: '/calculators/cdn/',
  },
  openGraph: {
    title: 'CDN Cost Calculator | Cost Nimbus',
    description: 'Compare six CDN plans across US and European delivery, monthly grants, volume tiers, account minimums and custom quotes.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CDN Cost Calculator | Cost Nimbus',
    description: 'Compare six CDN plans across US and European delivery, monthly grants, volume tiers, account minimums and custom quotes.',
  },
};

export default function CDNLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
