'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminShell } from '@/components/admin/gate';
import { QuestionnaireForm } from '@/components/portal/questionnaire-form';
import { EmptyState, PageLoading } from '@/components/portal/shell';
import { useLiveDoc } from '@/lib/portal/hooks';
import { useToast } from '@/hooks/use-toast';
import { TALK, type Answers, type QuestionnaireItem } from '@/lib/portal/types';

function AnswersView({ projectId, itemId }: { projectId: string; itemId: string }) {
  const { toast } = useToast();
  const item = useLiveDoc<QuestionnaireItem>(`items/${itemId}`);
  const answers = useLiveDoc<Answers>(`answers/${itemId}`);
  if (item.loading || answers.loading) return <PageLoading />;
  if (!item.data) return <div className="p-10"><EmptyState title="No existe este cuestionario" /></div>;

  const copy = async () => {
    const a = answers.data;
    let n = 0;
    const text = item.data!.sections.flatMap((s) => [
      `\n${s.title.toUpperCase()}`,
      ...s.qs.map((q) => {
        n++;
        const v = a?.answers?.[q.id];
        const shown = Array.isArray(v) ? v.join('; ') : v === TALK ? 'Lo hablamos' : v || '(sin responder)';
        const c = a?.comments?.[q.id];
        return `${n}. ${q.title}\n   → ${shown}${c ? `\n   Comentario: ${c}` : ''}`;
      }),
    ]).join('\n');
    await navigator.clipboard.writeText(`${item.data!.title}\n${text}`);
    toast({ title: 'Respuestas copiadas' });
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      {/* key: cuando llegan respuestas nuevas, se vuelve a pintar con ellas */}
      <QuestionnaireForm
        key={answers.data?.updatedAt?.toMillis() || 0}
        item={item.data}
        initial={answers.data}
        readOnly
        header={
          <div className="mb-6">
            <Link href={`/admin/p/${projectId}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />Proyecto
            </Link>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-headline text-4xl font-bold tracking-tight">{item.data.title}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {answers.data ? `Última edición de ${answers.data.updatedBy}` : 'Todavía nadie respondió.'}
                </p>
              </div>
              <Button variant="outline" className="gap-2" onClick={copy}><Copy className="h-4 w-4" />Copiar como texto</Button>
            </div>
          </div>
        }
      />
    </div>
  );
}

export default function AdminAnswersPage() {
  const { projectId, itemId } = useParams<{ projectId: string; itemId: string }>();
  return (
    <AdminShell>
      <AnswersView projectId={projectId} itemId={itemId} />
    </AdminShell>
  );
}
