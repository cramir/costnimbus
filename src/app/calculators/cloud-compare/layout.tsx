import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AWS vs Azure vs GCP Cloud Cost Calculator',
  description: 'Estimate monthly AWS, Azure and Google Cloud costs for Linux compute, object storage, managed MySQL and tiered internet transfer in US regions.',
  keywords: 'AWS vs Azure vs GCP, cloud cost comparison, AWS pricing, Azure pricing, GCP pricing, multi-cloud calculator',
  alternates: {
    canonical: '/calculators/cloud-compare/',
  },
  openGraph: {
    title: 'AWS vs Azure vs GCP Cloud Cost Calculator | Cost Nimbus',
    description: 'Estimate monthly AWS, Azure and Google Cloud costs for Linux compute, object storage, managed MySQL and tiered internet transfer in US regions.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AWS vs Azure vs GCP Calculator | Cost Nimbus',
    description: 'Estimate monthly AWS, Azure and Google Cloud costs for Linux compute, object storage, managed MySQL and tiered internet transfer in US regions.',
  },
};

export default function CloudCompareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
