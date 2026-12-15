import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/portal/auth';

export const metadata: Metadata = {
  title: 'Portal de clientes · Fer Soliz',
  robots: { index: false, follow: false },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
