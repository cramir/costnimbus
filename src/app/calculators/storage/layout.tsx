import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'S3 vs R2 vs Backblaze B2 Storage Calculator',
  description: 'Compare S3, Cloudflare R2 and Backblaze B2 storage, requests and data transfer for your workload.',
  keywords: 'S3 vs R2, Backblaze B2, cloud storage cost comparison, S3 pricing, Cloudflare R2 pricing, storage calculator',
  alternates: {
    canonical: '/calculators/storage/',
  },
  openGraph: {
    title: 'S3 vs R2 vs Backblaze B2 Storage Calculator | Cost Nimbus',
    description: 'Compare S3, Cloudflare R2 and Backblaze B2 storage, requests and data transfer for your workload.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'S3 vs R2 vs Backblaze B2 Storage Calculator | Cost Nimbus',
    description: 'Compare S3, Cloudflare R2 and Backblaze B2 storage, requests and data transfer for your workload.',
  },
};

export default function StorageLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
