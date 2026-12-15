'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { doc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { Check, MessageSquare, MessagesSquare, Sparkles, ArrowRight, Send, CloudOff, CornerDownRight } from 'lucide-react';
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

const plainTitle = (t: string) => t.replace(/^[A-Z]\.\s*/, '');

function ProgressRing({ pct, size = 52 }: { pct: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="5" className="stroke-muted" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="5" strokeLinecap="round"
        className="stroke-live transition-[stroke-dashoffset] duration-700"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}
      />
    </svg>
  );
}

export function QuestionnaireForm({
  item,
  initial,
  readOnly = false,
  projectName,
  actor,
  header,
}: {
  item: QuestionnaireItem;
  initial: Answers | null;
  readOnly?: boolean;
  projectName?: string;
  /** Quien responde por link privado, sin cuenta. Firma las respuestas en lugar del correo. */
  actor?: string;
  /** Título y textos de la página: van en la columna principal, al lado del índice. */
  header?: ReactNode;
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
  const [activeSec, setActiveSec] = useState(item.sections[0]?.id || '');

  // Sección activa: la última cuyo título ya cruzó la mitad de la pantalla.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let cur = item.sections[0]?.id || '';
        for (const s of item.sections) {
          const el = refs.current[`sec-${s.id}`];
          if (el && el.getBoundingClientRect().top < window.innerHeight * 0.5) cur = s.id;
        }
        setActiveSec(cur);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [item.sections]);

  // En el celular, la fila de secciones se desliza para dejar la activa en el centro.
  const chipsRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const nav = chipsRef.current;
    const chip = nav?.querySelector<HTMLElement>(`[data-sec="${activeSec}"]`);
    if (!nav || !chip || !nav.offsetParent) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const left = chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
  }, [activeSec]);

  const goSection = (id: string) => {
    const el = refs.current[`sec-${id}`];
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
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

  const saveLabel = !readOnly && saveState !== 'idle' && (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
      {saveState === 'saving' && t('saving')}
      {saveState === 'saved' && (<><Check className="h-3.5 w-3.5 text-live" />{t('saved')}</>)}
      {saveState === 'error' && (<><CloudOff className="h-3.5 w-3.5 text-destructive" />{t('saveError')}</>)}
    </span>
  );

  return (
    <div className="pb-28 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 xl:gap-16">
      {/* Índice lateral (escritorio) */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6 pr-1">
          <div className="flex items-center gap-3.5 rounded-2xl border bg-card p-4">
            <div className="relative">
              <ProgressRing pct={pct} />
              <span className="absolute inset-0 grid place-items-center text-[11px] font-bold tabular-nums">{pct}%</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold tabular-nums">{t('answeredOf', { n: done, total: all.length })}</p>
              <div className="mt-0.5 min-h-[18px]">{saveLabel}</div>
            </div>
          </div>

          <p className="mt-6 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('sections')}</p>
          <nav aria-label={t('sections')} className="mt-2">
            <ol className="space-y-0.5">
              {item.sections.map((s, si) => {
                const n = s.qs.filter((q) => isAnswered(q, answers, comments)).length;
                const full = n === s.qs.length;
                const active = activeSec === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => goSection(s.id)}
                      aria-current={active ? 'location' : undefined}
                      className={cn(
                        'group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors',
                        active ? 'bg-muted font-semibold text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'grid h-6 w-6 shrink-0 place-items-center rounded-lg border text-[11px] font-bold tabular-nums transition-colors',
                          full ? 'border-live bg-live text-white' : active ? 'border-foreground/30 bg-background' : 'bg-background',
                        )}
                        aria-hidden
                      >
                        {full ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : si + 1}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{plainTitle(s.title)}</span>
                      <span className={cn('shrink-0 text-xs tabular-nums', full ? 'text-live' : 'text-muted-foreground')}>
                        {n}/{s.qs.length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {!readOnly && (
            <div className="mt-6 grid gap-2">
              {done < all.length && (
                <Button variant="outline" onClick={nextPending} className="w-full justify-between">
                  {t('nextPending')}<ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant={done === all.length ? 'default' : 'ghost'}
                onClick={() => goTo('__submit', 'start')}
                className="w-full justify-between"
              >
                {t('goSubmit')}<CornerDownRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </aside>

      <div className="min-w-0 max-w-3xl">
      {header}
      {/* Barra de avance (celular y tablet) */}
      <div className="sticky top-16 z-30 -mx-4 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:mx-0 md:rounded-2xl md:border lg:hidden">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium tabular-nums">{t('answeredOf', { n: done, total: all.length })}</span>
              {saveLabel}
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
        <nav ref={chipsRef} className="relative mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]" aria-label={t('sections')}>
          {item.sections.map((s) => {
            const n = s.qs.filter((q) => isAnswered(q, answers, comments)).length;
            const full = n === s.qs.length;
            const active = activeSec === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => goSection(s.id)}
                data-sec={s.id}
                aria-current={active ? 'location' : undefined}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-300 hover:bg-muted',
                  full && 'border-live/40 text-live',
                  active && 'border-foreground bg-foreground text-background hover:bg-foreground/90',
                )}
              >
                {plainTitle(s.title)} <span className="tabular-nums opacity-70">{n}/{s.qs.length}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {item.intro && <p className="mt-8 max-w-2xl text-muted-foreground whitespace-pre-line">{item.intro}</p>}
      {!readOnly && <p className="mt-3 text-sm text-muted-foreground">{t(actor ? 'linkNote' : 'sharedNote')}</p>}

      {item.sections.map((s, si) => (
        <section key={s.id} id={`sec-${s.id}`} ref={(el) => { refs.current[`sec-${s.id}`] = el; }} className="mt-12 scroll-mt-44 lg:scroll-mt-24">
          <p className="text-sm font-semibold uppercase tracking-wider text-live">
            {si + 1} / {item.sections.length}
          </p>
          <h2 className="mt-1 font-headline text-3xl font-bold tracking-tight">{plainTitle(s.title)}</h2>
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
                    'scroll-mt-48 rounded-2xl border bg-card p-5 transition-all duration-300 md:p-6 lg:scroll-mt-28',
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
          className="mt-14 scroll-mt-44 rounded-3xl border bg-card p-7 md:p-9 lg:scroll-mt-24"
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
    </div>
  );
}
