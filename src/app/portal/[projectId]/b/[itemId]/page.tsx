'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { ModularQuote } from '@/components/portal/modular-quote';
import { useLiveDoc } from '@/lib/portal/hooks';
import { usePortalT } from '@/lib/portal/i18n';
import { isModular, type Project, type QuoteItem } from '@/lib/portal/types';

function View({ projectId, itemId }: { projectId: string; itemId: string }) {
  const { t } = usePortalT();
  const item = useLiveDoc<QuoteItem>(`items/${itemId}`);
  const project = useLiveDoc<Project>(`projects/${projectId}`);

  if (item.loading) return <PageLoading />;
  const q = item.data;
  // Un borrador solo lo abre el admin (en el portal no aparece en la lista).
  if (!q || q.kind !== 'quote' || !isModular(q)) {
    return <div className="container mx-auto max-w-3xl px-4 py-16"><EmptyState title={t('notFound')} /></div>;
  }

  return (
    <ModularQuote
      quote={q}
      projectName={project.data?.name}
      canDecide
      inShell
      lead={
        <Link href={`/portal/${projectId}`} aria-label={t('back')} title={project.data?.name || t('back')}
          className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] border bg-card text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Link>
      }
    />
  );
}

export default function BudgetPage() {
  const { t } = usePortalT();
  const { projectId, itemId } = useParams<{ projectId: string; itemId: string }>();
  return (
    <PortalShell area={t('portal')}>
      <RequireSession>
        <View projectId={projectId} itemId={itemId} />
      </RequireSession>
    </PortalShell>
  );
}
