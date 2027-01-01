import type { Metadata } from 'next';

const title = 'Managed Database Cost Calculator | RDS, Aurora, Neon & PlanetScale';
const description = 'Estimate RDS and Aurora costs by engine, storage, I/O and replica count. Compare separate Neon Scale and PlanetScale Vitess scenarios with your storage quote.';

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: '/calculators/managed-db/' },
  openGraph: { title, description, type: 'website', url: '/calculators/managed-db/' },
  twitter: { card: 'summary_large_image', title, description },
};

export default function ManagedDBLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
