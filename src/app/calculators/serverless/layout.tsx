import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Serverless Cost Calculator — Lambda vs Azure Functions vs GCP vs Cloudflare Workers',
  description: 'Estimate AWS Lambda, Azure Functions, Cloud Run, Workers Paid and Vercel Pro costs with duration, memory, active CPU and plan allowances.',
  keywords: 'serverless cost calculator, AWS Lambda pricing, Azure Functions cost, GCP Cloud Functions, Cloudflare Workers pricing, serverless comparison',
  alternates: {
    canonical: '/calculators/serverless/',
  },
  openGraph: {
    title: 'Serverless Cost Calculator | Cost Nimbus',
    description: 'Estimate AWS Lambda, Azure Functions, Cloud Run, Workers Paid and Vercel Pro costs with duration, memory, active CPU and plan allowances.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Serverless Cost Calculator | Cost Nimbus',
    description: 'Estimate AWS Lambda, Azure Functions, Cloud Run, Workers Paid and Vercel Pro costs with duration, memory, active CPU and plan allowances.',
  },
};

export default function ServerlessLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
