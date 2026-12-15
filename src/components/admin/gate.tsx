'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalShell } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { useAuth } from '@/lib/portal/auth';

function OnlyAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin, email, signOut } = useAuth();
  if (isAdmin) return <>{children}</>;
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
      <h1 className="mt-4 font-headline text-2xl font-bold">Esta zona es solo para Fer</h1>
      <p className="mt-2 text-sm text-muted-foreground">Entraste como {email}. Si eres cliente, tu espacio está en el portal.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Button asChild><Link href="/portal">Ir al portal</Link></Button>
        <Button variant="outline" onClick={signOut}>Salir</Button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell area="Admin" showLanguage={false}>
      <RequireSession loginTitle="Panel de admin" loginLead="Entra con tu cuenta de Google de administrador.">
        <OnlyAdmin>{children}</OnlyAdmin>
      </RequireSession>
    </PortalShell>
  );
}

export function AdminPage({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`container mx-auto px-4 py-8 md:px-6 md:py-12 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>{children}</div>;
}
