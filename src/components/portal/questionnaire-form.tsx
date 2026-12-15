'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { Check, MessageSquare, MessagesSquare, Sparkles, ArrowRight, Send, CloudOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { firebase } from '@/lib/firebase';
import { useAuth } from '@/lib/portal/auth';
import { usePortalT } from '@/lib/portal/i18n';
import { notifyFer } from '@/lib/portal/notify';
import { TALK, type Answers, type Question, type QuestionnaireItem } from '@/lib/portal/types';
import { cn } from '@/lib/utils';

type Vals = Record<string, string | string[]>;

function isAnswered(q: Question, a: Vals, c: Record<string, string>) {
  const v = a[q.id];
  if (q.type === 'many') return (Array.isArray(v) && v.length > 0) || !!c[q.id]?.trim();
  return typeof v === 'string' && v.length > 0;
}

export function QuestionnaireForm({
  item,
  initial,
  readOnly = false,
  projectName,
  actor,
}: {
  item: QuestionnaireItem;
  initial: Answers | null;
  readOnly?: boolean;
  projectName?: string;
  /** Quien responde por link privado, sin cuenta. Firma las respuestas en lugar del correo. */
  actor?: string;
}) {
  const { t, lang } = usePortalT();
  const auth = useAuth();
  const email = actor ?? auth.email;
  const displayName = actor ?? (auth.user?.displayName || auth.email);
  const { toast } = useToast();
  const [answers, setAnswers] = useState<Vals>(initial?.answers || {});
  const [comments, setComments] = useState<Record<string, string>>(initial?.comments || {});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>(
    () => Object.fromEntries(Object.entries(initial?.comments || {}).filter(([, v]) => v?.trim()).map(([k]) => [k, true])),
  );
  const [submitted, setSubmitted] = useState<{ at: Timestamp; by: string } | null>(
    initial?.submittedAt ? { at: initial.submittedAt as Timestamp, by: initial.submittedBy || '' } : null,
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [sending, setSending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const all = useMemo(() => item.sections.flatMap((s) => s.qs), [item.sections]);
  const numberOf = useMemo(() => Object.fromEntries(all.map((q, i) => [q.id, i + 1])), [all]);
  const done = all.filter((q) => isAnswered(q, answers, comments)).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;

  const persist = useCallback(
    async (a: Vals, c: Record<string, string>, extra?: { submittedAt: Timestamp; submittedBy: string } | null) => {
      setSaveState('saving');
      try {
        const sub = extra ?? (submitted ? { submittedAt: submitted.at, submittedBy: submitted.by } : null);
        await setDoc(doc(firebase().db, 'answers', item.id), {
          clientId: item.clientId,
          answers: a,
          comments: Object.fromEntries(Object.entries(c).filter(([, v]) => v.trim())),
          updatedBy: email,
          updatedAt: serverTimestamp(),
          ...(sub || {}),
          ...(item.shareToken ? { shareToken: item.shareToken } : {}),
        });
        setSaveState('saved');
        return true;
      } catch (e) {
        console.error(e);
        setSaveState('error');
        return false;
      }
    },
    [item.id, item.clientId, item.shareToken, email, submitted],
  );

  const schedule = (a: Vals, c: Record<string, string>) => {
    if (readOnly) return;
    clearTimeout(timer.current);
    setSaveState('saving');
    timer.current = setTimeout(() => persist(a, c), 700);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const goTo = (id: string, block: ScrollLogicalPosition = 'center') => {
    const el = refs.current[id];
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block });
    el.classList.add('ring-4', 'ring-primary/20');
    setTimeout(() => el.classList.remove('ring-4', 'ring-primary/20'), 900);
  };

  const pick = (q: Question, value: string) => {
    if (readOnly) return;
    const first = !isAnswered(q, answers, comments);
    let next: Vals;
    if (q.type === 'one') {
      next = { ...answers, [q.id]: value };
    } else {
      const cur = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
      next = { ...answers, [q.id]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
    }
    setAnswers(next);
    schedule(next, comments);
    if (q.type === 'one' && first) {
      const idx = all.findIndex((x) => x.id === q.id);
      const nx = all[idx + 1];
      if (nx && !isAnswered(nx, next, comments)) setTimeout(() => goTo(nx.id), 350);
    }
  };

  const setComment = (q: Question, v: string) => {
    const next = { ...comments, [q.id]: v };
    setComments(next);
    schedule(answers, next);
  };

  const nextPending = () => {
    const left = all.filter((q) => !isAnswered(q, answers, comments));
    if (!left.length) return goTo('__submit', 'start');
    const y = window.scrollY + 140;
    const after = left.find((q) => (refs.current[q.id]?.getBoundingClientRect().top ?? 0) + window.scrollY > y);
    goTo((after || left[0]).id, 'start');
  };

  const submit = async () => {
    clearTimeout(timer.current);
    setSending(true);
    const stamp = { submittedAt: Timestamp.now(), submittedBy: email };
    const ok = await persist(answers, comments, stamp);
    setSending(false);
    if (!ok) return;
    setSubmitted({ at: stamp.submittedAt, by: email });
    toast({ title: t('submittedToast') });
    const lines = item.sections.flatMap((s) => [
      `\n${s.title.toUpperCase()}`,
      ...s.qs.map((q) => {
        const v = answers[q.id];
        const shown = Array.isArray(v) ? v.join('; ') : v === TALK ? 'Lo hablamos' : v || '(sin responder)';
        const c = comments[q.id]?.trim();
        return `${numberOf[q.id]}. ${q.title}\n   → ${shown}${c ? `\n   Comentario: ${c}` : ''}`;
      }),
    ]);
    notifyFer(
      `Respuestas: ${item.title} (${done}/${all.length})`,
      displayName,
      actor ? '' : email,
      `Proyecto: ${projectName || item.projectId}\n${lines.join('\n')}`,
    );
  };

  const fmtDate = (ts: Timestamp) =>
    ts.toDate().toLocaleString(lang === 'es' ? 'es-AR' : 'en-US', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="pb-28">
      {/* Barra de avance */}
      <div className="sticky top-16 z-30 -mx-4 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:mx-0 md:rounded-2xl md:border">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium tabular-nums">{t('answeredOf', { n: done, total: all.length })}</span>
              {!readOnly && (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
                  {saveState === 'saving' && t('saving')}
                  {saveState === 'saved' && (<><Check className="h-3.5 w-3.5 text-live" />{t('saved')}</>)}
                  {saveState === 'error' && (<><CloudOff className="h-3.5 w-3.5 text-destructive" />{t('saveError')}</>)}
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-live transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {!readOnly && (
            <Button size="sm" variant="outline" onClick={nextPending} className="shrink-0 gap-1.5">
              <span className="hidden sm:inline">{t('nextPending')}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
        <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]" aria-label="Secciones">
          {item.sections.map((s) => {
            const n = s.qs.filter((q) => isAnswered(q, answers, comments)).length;
            const full = n === s.qs.length;
            return (
              <a
                key={s.id}
                href={`#sec-${s.id}`}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-muted',
                  full && 'border-live/40 text-live',
                )}
              >
                {s.title.replace(/^[A-Z]\.\s*/, '')} <span className="tabular-nums opacity-70">{n}/{s.qs.length}</span>
              </a>
            );
          })}
        </nav>
      </div>

      {item.intro && <p className="mt-8 max-w-2xl text-muted-foreground whitespace-pre-line">{item.intro}</p>}
      {!readOnly && <p className="mt-3 text-sm text-muted-foreground">{t(actor ? 'linkNote' : 'sharedNote')}</p>}

      {item.sections.map((s, si) => (
        <section key={s.id} id={`sec-${s.id}`} className="mt-12 scroll-mt-44">
          <p className="text-sm font-semibold uppercase tracking-wider text-live">
            {si + 1} / {item.sections.length}
          </p>
          <h2 className="mt-1 font-headline text-3xl font-bold tracking-tight">{s.title.replace(/^[A-Z]\.\s*/, '')}</h2>
          {s.intro && <p className="mt-2 max-w-2xl text-muted-foreground">{s.intro}</p>}

          <div className="mt-6 space-y-4">
            {s.qs.map((q) => {
              const answered = isAnswered(q, answers, comments);
              const v = answers[q.id];
              const selected = (opt: string) => (q.type === 'one' ? v === opt : Array.isArray(v) && v.includes(opt));
              return (
                <article
                  key={q.id}
                  ref={(el) => { refs.current[q.id] = el; }}
                  className={cn(
                    'scroll-mt-48 rounded-2xl border bg-card p-5 transition-all duration-300 md:p-6',
                    answered && 'border-live/40',
                  )}
                >
                  <div className="flex gap-3.5">
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-xl border text-xs font-bold tabular-nums transition-colors',
                        answered ? 'border-live bg-live text-white' : 'bg-muted/60 text-muted-foreground',
                      )}
                      aria-hidden
                    >
                      {answered ? <Check className="h-4 w-4" /> : numberOf[q.id]}
                    </span>
                    <div className="min-w-0">
                      <h3 id={`qt-${q.id}`} className="text-[17px] font-semibold leading-snug">{q.title}</h3>
                      {q.ctx && <p className="mt-1.5 text-sm text-muted-foreground">{q.ctx}</p>}
                      {q.type === 'many' && <p className="mt-1.5 text-xs text-muted-foreground">{q.hint || t('many')}</p>}
                    </div>
                  </div>

                  <div
                    className="mt-4 grid gap-2 md:ml-[46px]"
                    role={q.type === 'one' ? 'radiogroup' : 'group'}
                    aria-labelledby={`qt-${q.id}`}
                  >
                    {q.opts.map((o) => {
                      const on = selected(o.t);
                      return (
                        <label
                          key={o.t}
                          className={cn(
                            'group relative flex gap-3 rounded-xl border-[1.5px] p-3.5 transition-colors',
                            readOnly ? 'cursor-default' : 'cursor-pointer hover:bg-muted/40',
                            on ? 'border-primary bg-primary/[0.04]' : 'border-border',
                          )}
                        >
                          <input
                            type={q.type === 'one' ? 'radio' : 'checkbox'}
                            name={q.id}
                            value={o.t}
                            checked={on}
                            disabled={readOnly}
                            onChange={() => pick(q, o.t)}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden
                            className={cn(
                              'mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-[1.5px] transition-all peer-focus-visible:ring-4 peer-focus-visible:ring-primary/25',
                              q.type === 'one' ? 'rounded-full' : 'rounded-md',
                              on ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
                            )}
                          >
                            {on && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="font-medium">{o.t}</span>
                            {o.rec && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-live/15 px-2 py-0.5 align-[2px] text-[10.5px] font-semibold uppercase tracking-wide text-live">
                                <Sparkles className="h-2.5 w-2.5" />
                                {t('recommend')}
                              </span>
                            )}
                            {o.d && <span className="mt-0.5 block text-sm text-muted-foreground">{o.d}</span>}
                            {o.why && (
                              <span className="mt-1.5 flex gap-1.5 text-[13px] text-muted-foreground">
                                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-live" />
                                {o.why}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 md:ml-[46px]">
                    {q.type === 'one' && (
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => pick(q, TALK)}
                        aria-pressed={v === TALK}
                        title={t('talkHint')}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-dashed px-3 py-1 text-[13px] font-medium text-muted-foreground transition-colors',
                          !readOnly && 'hover:border-foreground/40 hover:text-foreground',
                          v === TALK && 'border-solid border-primary bg-primary/[0.06] text-foreground',
                        )}
                      >
                        <MessagesSquare className="h-3.5 w-3.5" />
                        {t('talk')}
                      </button>
                    )}
                    {(!readOnly || comments[q.id]?.trim()) && (
                      <button
                        type="button"
                        onClick={() => setOpenComments((o) => ({ ...o, [q.id]: !o[q.id] }))}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-dashed px-3 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground',
                          comments[q.id]?.trim() && 'border-solid border-primary bg-primary/[0.06] text-foreground',
                        )}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {comments[q.id]?.trim() ? t('comment') : t('addComment')}
                      </button>
                    )}
                  </div>
                  {openComments[q.id] && (
                    <div className="mt-3 md:ml-[46px]">
                      <Textarea
                        autoFocus={!readOnly && !comments[q.id]}
                        readOnly={readOnly}
                        aria-label={`${t('comment')}: ${q.title}`}
                        placeholder={t('commentPh')}
                        value={comments[q.id] || ''}
                        onChange={(e) => setComment(q, e.target.value)}
                        className="min-h-[76px]"
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}

      {!readOnly && (
        <section
          ref={(el) => { refs.current.__submit = el; }}
          className="mt-14 scroll-mt-44 rounded-3xl border bg-card p-7 md:p-9"
        >
          <h2 className="font-headline text-2xl font-bold">{done === all.length ? '🎉 ' : ''}{t('submit')}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {done < all.length ? t('pendingLeft', { n: all.length - done }) : t(actor ? 'linkNote' : 'sharedNote')}
          </p>
          {done < all.length && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {all.filter((q) => !isAnswered(q, answers, comments)).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goTo(q.id)}
                  title={q.title}
                  className="rounded-lg border bg-muted/40 px-2.5 py-1 text-xs font-semibold tabular-nums hover:border-primary"
                >
                  {numberOf[q.id]}
                </button>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={submit} disabled={sending} className="gap-2">
              <Send className="h-4 w-4" />
              {submitted ? t('resubmit') : t('submit')}
            </Button>
            {submitted && <span className="text-sm text-muted-foreground">{t('submitted', { date: fmtDate(submitted.at) })}</span>}
          </div>
        </section>
      )}

      {readOnly && submitted && (
        <p className="mt-10 text-sm text-muted-foreground">
          {t('submitted', { date: fmtDate(submitted.at) })} · {submitted.by}
        </p>
      )}
    </div>
  );
}
