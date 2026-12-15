import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/portal/auth';

export const metadata: Metadata = {
  title: 'Admin · Fer Soliz',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
