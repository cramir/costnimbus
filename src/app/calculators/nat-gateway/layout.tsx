import type { Metadata } from 'next';

const description = 'Compare AWS NAT and VPC endpoint costs using traffic shares and remaining NAT gateway-hours.';

export const metadata: Metadata = {
  title: 'NAT Gateway Cost Calculator',
  description,
  keywords: 'NAT gateway cost, AWS NAT gateway savings, VPC endpoints, AWS cost optimization, NAT gateway calculator',
  alternates: {
    canonical: '/calculators/nat-gateway/',
  },
  openGraph: {
    title: 'NAT Gateway Cost Calculator | Cost Nimbus',
    description,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NAT Gateway Cost Calculator | Cost Nimbus',
    description,
  },
};

export default function NatGatewayLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
