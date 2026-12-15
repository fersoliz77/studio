'use client';

import Link from 'next/link';
import { collection, query, where } from 'firebase/firestore';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { ProjectStatusBadge } from '@/components/portal/badges';
import { firebase } from '@/lib/firebase';
import { useAuth } from '@/lib/portal/auth';
import { useLiveQuery } from '@/lib/portal/hooks';
import { usePortalT } from '@/lib/portal/i18n';
import { byNewest, type Client, type Project } from '@/lib/portal/types';

function ClientProjects({ client }: { client: Client }) {
  const { t } = usePortalT();
  const projects = useLiveQuery<Project>(
    () =>
      query(
        collection(firebase().db, 'projects'),
        where('clientId', '==', client.id),
        where('visibility', '==', 'client'),
      ),
    [client.id],
  );
  const list = [...projects.data].sort(byNewest);
  if (projects.loading || !list.length) return null;
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {client.company || client.name}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {list.map((p) => (
          <Link
            key={p.id}
            href={`/portal/${p.id}`}
            className="group flex flex-col rounded-2xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-headline text-xl font-semibold leading-snug">{p.name}</h3>
              <ProjectStatusBadge status={p.status} />
            </div>
            {p.summary && <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">{p.summary}</p>}
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium">
              {t('open')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Home() {
  const { t } = usePortalT();
  const { user, email, isAdmin } = useAuth();
  const clients = useLiveQuery<Client>(
    () => query(collection(firebase().db, 'clients'), where('emails', 'array-contains', email)),
    [email],
  );
  const firstName = (user?.displayName || '').split(' ')[0];

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('portal')}</p>
      <h1 className="mt-2 font-headline text-4xl font-bold tracking-tight md:text-5xl">
        {t('hello')}{firstName ? `, ${firstName}` : ''} 👋
      </h1>
      {isAdmin && (
        <Button asChild variant="outline" className="mt-6 gap-2">
          <Link href="/admin">
            <LayoutDashboard className="h-4 w-4" />
            Panel de admin
          </Link>
        </Button>
      )}

      {clients.loading ? (
        <PageLoading />
      ) : clients.data.length ? (
        clients.data.map((c) => <ClientProjects key={c.id} client={c} />)
      ) : (
        <div className="mt-10">
          <EmptyState title={t('noAccessTitle')} text={t('noAccessText', { email })} />
        </div>
      )}
    </div>
  );
}

export default function PortalPage() {
  const { t } = usePortalT();
  return (
    <PortalShell area={t('portal')}>
      <RequireSession>
        <Home />
      </RequireSession>
    </PortalShell>
  );
}
