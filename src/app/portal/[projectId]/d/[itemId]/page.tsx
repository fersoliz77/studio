'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { DocFrame } from '@/components/portal/doc-frame';
import { useLiveDoc } from '@/lib/portal/hooks';
import { usePortalT } from '@/lib/portal/i18n';
import type { DocItem } from '@/lib/portal/types';

function View({ projectId, itemId }: { projectId: string; itemId: string }) {
  const { t } = usePortalT();
  const item = useLiveDoc<DocItem>(`items/${itemId}`);
  if (item.loading) return <PageLoading />;
  if (!item.data || item.data.kind !== 'doc') {
    return <div className="container mx-auto max-w-3xl px-4 py-16"><EmptyState title={t('notFound')} /></div>;
  }
  const d = item.data;
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={`/portal/${projectId}`} className="text-muted-foreground hover:text-foreground" aria-label={t('back')}>
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="truncate font-headline text-lg font-semibold">{d.title}</h1>
        </div>
        {d.url && (
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href={d.url} target="_blank" rel="noopener noreferrer">{t('openLink')}<ExternalLink className="h-4 w-4" /></a>
          </Button>
        )}
      </div>
      {d.html ? <DocFrame html={d.html} title={d.title} /> : <div className="p-8"><EmptyState title={d.title} text={d.description} /></div>}
    </div>
  );
}

export default function DocPage() {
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
