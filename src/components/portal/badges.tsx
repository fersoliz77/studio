'use client';

import { cn } from '@/lib/utils';
import { usePortalT, type PortalKey } from '@/lib/portal/i18n';
import type { ProjectStatus } from '@/lib/portal/types';

const styles: Record<ProjectStatus, string> = {
  proposal: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  active: 'bg-live/15 text-live',
  paused: 'bg-muted text-muted-foreground',
  done: 'bg-primary/10 text-foreground',
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const { t } = usePortalT();
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', styles[status] || styles.active)}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {t(`status_${status}` as PortalKey)}
    </span>
  );
}
