'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { collection, query, where } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, ClipboardList, ExternalLink, FileText, Receipt, StickyNote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { ProjectStatusBadge } from '@/components/portal/badges';
import { QuoteStatusBadge, QuoteView } from '@/components/portal/quote';
import { firebase } from '@/lib/firebase';
import { useLiveDoc, useLiveQuery } from '@/lib/portal/hooks';
import { usePortalT } from '@/lib/portal/i18n';
import {
  byNewest,
  countQuestions,
  formatMoney,
  isModular,
  quoteTotal,
  type Answers,
  type DocItem,
  type Item,
  type NoteItem,
  type Project,
  type QuestionnaireItem,
  type QuoteItem,
} from '@/lib/portal/types';

function QuestionnaireCard({ item, projectId }: { item: QuestionnaireItem; projectId: string }) {
  const { t, lang } = usePortalT();
  const answers = useLiveDoc<Answers>(`answers/${item.id}`);
  const total = countQuestions(item.sections || []);
  const ids = (item.sections || []).flatMap((s) => s.qs.map((q) => q));
  const done = answers.data
    ? ids.filter((q) => {
        const v = answers.data!.answers?.[q.id];
        return q.type === 'many' ? (Array.isArray(v) && v.length) || answers.data!.comments?.[q.id] : !!v;
      }).length
    : 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const sent = answers.data?.submittedAt;

  return (
    <Link
      href={`/portal/${projectId}/q/${item.id}`}
      className="group flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg md:flex-row md:items-center md:p-6"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/5 text-primary">
        <ClipboardList className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-headline text-lg font-semibold leading-snug">{item.title}</h3>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-live" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {t('answeredOf', { n: done, total })}
            {sent ? ` · ${t('submitted', { date: sent.toDate().toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US', { day: 'numeric', month: 'short' }) })}` : ''}
          </span>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
        {done ? t('review') : t('answer')}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

// Presupuesto por módulos: se abre en su propia página, que necesita más ancho.
function BudgetCard({ item, projectId }: { item: QuoteItem; projectId: string }) {
  const { t, lang } = usePortalT();
  const open = item.status === 'sent';
  return (
    <Link
      href={`/portal/${projectId}/b/${item.id}`}
      className="group flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg md:flex-row md:items-center md:p-6"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/5 text-primary">
        <Receipt className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-headline text-lg font-semibold leading-snug">{item.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <QuoteStatusBadge status={item.status} />
          <span className="text-sm tabular-nums text-muted-foreground">{formatMoney(quoteTotal(item), item.currency, lang)}</span>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
        {open ? t('bRespond') : t('bView')}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function DocCard({ item, projectId }: { item: DocItem; projectId: string }) {
  const { t } = usePortalT();
  const inner = (
    <>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/5 text-primary">
        <FileText className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-headline text-lg font-semibold leading-snug">{item.title}</h3>
        {item.description && <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>}
      </div>
      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
        {item.url ? t('openLink') : t('openDoc')}
        {item.url ? <ExternalLink className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
      </span>
    </>
  );
  const cls =
    'group flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg md:flex-row md:items-center md:p-6';
  return item.url && !item.html ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link href={`/portal/${projectId}/d/${item.id}`} className={cls}>{inner}</Link>
  );
}

function NoteCard({ item }: { item: NoteItem }) {
  const { lang } = usePortalT();
  return (
    <article className="rounded-2xl border bg-card p-5 md:p-6">
      <div className="flex items-start gap-3">
        <StickyNote className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <h3 className="font-semibold">{item.title}</h3>
          {item.createdAt && (
            <p className="text-xs text-muted-foreground">
              {item.createdAt.toDate().toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
          <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{item.body}</p>
        </div>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function ProjectView({ projectId }: { projectId: string }) {
  const { t } = usePortalT();
  const project = useLiveDoc<Project>(`projects/${projectId}`);
  const p = project.data;
  const items = useLiveQuery<Item>(
    () =>
      p
        ? query(
            collection(firebase().db, 'items'),
            where('clientId', '==', p.clientId),
            where('projectId', '==', projectId),
            where('visibility', '==', 'client'),
          )
        : null,
    [p?.clientId, projectId],
  );

  if (project.loading) return <PageLoading />;
  if (!p) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <EmptyState title={t('notFound')}>
          <Button asChild variant="outline"><Link href="/portal">{t('back')}</Link></Button>
        </EmptyState>
      </div>
    );
  }

  const list = [...items.data].sort(byNewest);
  const quotes = list.filter((i): i is QuoteItem => i.kind === 'quote' && i.status !== 'draft');
  const qs = list.filter((i): i is QuestionnaireItem => i.kind === 'questionnaire');
  const docs = list.filter((i): i is DocItem => i.kind === 'doc');
  const notes = list.filter((i): i is NoteItem => i.kind === 'note');

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 md:px-6 md:py-14">
      <Link href="/portal" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        {t('yourProjects')}
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-headline text-4xl font-bold tracking-tight md:text-5xl">{p.name}</h1>
        <ProjectStatusBadge status={p.status} />
      </div>
      {p.summary && <p className="mt-3 max-w-2xl text-lg text-muted-foreground whitespace-pre-line">{p.summary}</p>}

      {items.loading ? (
        <PageLoading />
      ) : !list.length ? (
        <div className="mt-12"><EmptyState title={t('nothingYet')} /></div>
      ) : (
        <>
          {qs.length > 0 && (
            <Section title={t('questionnaires')}>
              {qs.map((i) => <QuestionnaireCard key={i.id} item={i} projectId={projectId} />)}
            </Section>
          )}
          {quotes.length > 0 && (
            <Section title={t('quotes')}>
              {quotes.map((i) =>
                isModular(i) ? <BudgetCard key={i.id} item={i} projectId={projectId} /> : <QuoteView key={i.id} quote={i} projectName={p.name} canDecide />,
              )}
            </Section>
          )}
          {docs.length > 0 && (
            <Section title={t('docs')}>
              {docs.map((i) => <DocCard key={i.id} item={i} projectId={projectId} />)}
            </Section>
          )}
          {notes.length > 0 && (
            <Section title={t('notes')}>
              {notes.map((i) => <NoteCard key={i.id} item={i} />)}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

export default function PortalProjectPage() {
  const { t } = usePortalT();
  const { projectId } = useParams<{ projectId: string }>();
  return (
    <PortalShell area={t('portal')}>
      <RequireSession>
        <ProjectView projectId={projectId} />
      </RequireSession>
    </PortalShell>
  );
}
