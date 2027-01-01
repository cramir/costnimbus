import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SIEM Total Cost of Ownership Calculator',
  description: 'Compare Splunk, Sentinel, Elastic and Wazuh monthly costs. Choose a Sentinel plan and model Elastic Basic, Hosted or Serverless.',
  keywords: 'SIEM cost calculator, Splunk pricing, Microsoft Sentinel cost, Elastic SIEM, Wazuh TCO, SIEM comparison',
  alternates: {
    canonical: '/calculators/siem/',
  },
  openGraph: {
    title: 'SIEM TCO Calculator: Splunk vs Sentinel vs Elastic vs Wazuh | Cost Nimbus',
    description: 'Compare Splunk, Sentinel, Elastic and Wazuh monthly costs. Choose a Sentinel plan and model Elastic Basic, Hosted or Serverless.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SIEM TCO Calculator | Cost Nimbus',
    description: 'Compare Splunk, Sentinel, Elastic and Wazuh monthly costs. Choose a Sentinel plan and model Elastic Basic, Hosted or Serverless.',
  },
};

export default function SIEMLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
