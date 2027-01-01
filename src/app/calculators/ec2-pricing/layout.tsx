import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EC2 Pricing Calculator — On-Demand vs Reserved vs Spot Instances',
  description: 'Compare EC2 On-Demand, Reserved Instance and user-entered Spot rates. Estimate Linux compute costs for your instance size, count and running hours.',
  keywords: 'EC2 pricing calculator, reserved instance savings, spot instance cost, AWS EC2 on-demand vs reserved, EC2 pricing comparison',
  alternates: {
    canonical: '/calculators/ec2-pricing/',
  },
  openGraph: {
    title: 'EC2 Pricing Calculator | Cost Nimbus',
    description: 'Compare EC2 On-Demand, Reserved Instance and user-entered Spot rates. Estimate Linux compute costs for your instance size, count and running hours.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EC2 Pricing Calculator | Cost Nimbus',
    description: 'Compare EC2 On-Demand, Reserved Instance and user-entered Spot rates. Estimate Linux compute costs for your instance size, count and running hours.',
  },
};

export default function EC2PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
