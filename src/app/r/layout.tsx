import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/portal/auth';

export const metadata: Metadata = {
  title: 'Preguntas · Fer Soliz',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function LinkLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
