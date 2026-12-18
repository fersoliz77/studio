'use client';

// Presupuesto por módulos en una sola pantalla: tabla con casillas, total y tiempo arriba, respuesta abajo.
// Los obligatorios vienen marcados y fijos; el resto se suma o se quita. Si el presupuesto trae
// "express", se puede pedir en menos tiempo con un recargo.
// Responde un miembro del cliente (con su correo) o quien abre el link privado (actor).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Check, CheckCircle2, Info, X as XIcon } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { firebase } from '@/lib/firebase';
import { useAuth } from '@/lib/portal/auth';
import { usePortalT } from '@/lib/portal/i18n';
import { notifyFer } from '@/lib/portal/notify';
import {
  closeSelection, defaultSelection, formatMoney, modulesTotal, type QuoteGroup, type QuoteItem, type QuoteModule, type QuoteStatus,
} from '@/lib/portal/types';
import { cn } from '@/lib/utils';

type Decided = Pick<QuoteItem, 'status' | 'selection' | 'decidedTotal' | 'decidedBy' | 'decisionNote' | 'decidedExpress'>;

/** Reparte los grupos en 3 columnas parejas, respetando el orden. */
function columns(groups: QuoteGroup[], mods: QuoteModule[]) {
  const cols: QuoteGroup[][] = [[], [], []];
  const load = [0, 0, 0];
  for (const g of groups) {
    const i = load.indexOf(Math.min(...load));
    cols[i].push(g);
    load[i] += mods.filter((m) => m.group === g.id).length + 1.6;
  }
  return cols.filter((c) => c.length);
}

/** Alto de fila para que la columna más larga llene justo el espacio (solo en pantallas grandes). */
const FIT = '(min-width: 1001px) and (min-height: 641px)';
function fitRows(grid: HTMLElement) {
  if (!window.matchMedia(FIT).matches) {
    grid.style.removeProperty('--bq-row');
    return;
  }
  const H = grid.clientHeight;
  let row = 44;
  grid.querySelectorAll<HTMLElement>('.bq-col').forEach((col) => {
    const cards = [...col.querySelectorAll<HTMLElement>('.bq-grp')];
    const rows = col.querySelectorAll('tr').length;
    const heads = cards.reduce((s, c) => s + (c.querySelector<HTMLElement>('.bq-gh')?.offsetHeight || 0) + 2, 0);
    const gaps = (cards.length - 1) * parseFloat(getComputedStyle(col).rowGap || '0');
    if (rows) row = Math.min(row, (H - heads - gaps - rows) / rows);
  });
  grid.style.setProperty('--bq-row', `${Math.max(20, Math.floor(row))}px`);
}


/** Texto de una condición: cada línea es un párrafo; las que empiezan con "- " forman una lista. */
function TermBody({ text }: { text: string }) {
  const blocks: (string | string[])[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('- ')) {
      const last = blocks[blocks.length - 1];
      if (Array.isArray(last)) last.push(line.slice(2)); else blocks.push([line.slice(2)]);
    } else blocks.push(line);
  }
  return (
    <>
      {blocks.map((b, i) => (Array.isArray(b)
        ? <ul key={i}>{b.map((li, j) => <li key={j}>{li}</li>)}</ul>
        : <p key={i}>{b}</p>))}
    </>
  );
}

export function ModularQuote({
  quote,
  projectName,
  canDecide,
  actor,
  forName,
  lead,
  inShell,
}: {
  quote: QuoteItem;
  projectName?: string;
  canDecide: boolean;
  /** Quien responde por el link privado; firma la respuesta en lugar del correo. */
  actor?: string;
  /** Para quién es ("para Angelo"). */
  forName?: string;
  /** Lo que va a la izquierda del título (logo o volver). */
  lead?: ReactNode;
  /** Dentro del portal, debajo de la barra de arriba. */
  inShell?: boolean;
}) {
  const { t, lang } = usePortalT();
  const { email, user } = useAuth();
  const mods = useMemo(() => quote.modules || [], [quote.modules]);
  const byId = useMemo(() => new Map(mods.map((m) => [m.id, m])), [mods]);
  const [local, setLocal] = useState<Decided | null>(null);
  const q = { ...quote, ...(local || {}) };
  const decided = q.status === 'accepted' || q.status === 'rejected';
  const open = canDecide && q.status === 'sent' && !decided;
  const KEY = `bq-${quote.id}`;
  const XP = quote.express;
  const BD = quote.bundle;

  const [sel, setSel] = useState<string[]>(() =>
    quote.selection?.length ? closeSelection(quote, quote.selection) : defaultSelection(quote),
  );
  const [fast, setFast] = useState(!!quote.decidedExpress);
  // Lo que marcó queda guardado en el navegador hasta que responde.
  useEffect(() => {
    if (!open) return;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(saved)) setSel(closeSelection(quote, saved));
      setFast(localStorage.getItem(`${KEY}-x`) === '1');
    } catch { /* sin storage */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [KEY]);
  useEffect(() => {
    if (!decided) return;
    if (q.selection) setSel(closeSelection(quote, q.selection));
    setFast(!!q.decidedExpress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decided, q.selection?.join(','), q.decidedExpress]);

  const save = (next: string[], x: boolean) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      localStorage.setItem(`${KEY}-x`, x ? '1' : '');
    } catch { /* sin storage */ }
  };
  const toggle = (m: QuoteModule) => {
    if (!open || m.required) return;
    const on = sel.includes(m.id);
    let next = on ? sel.filter((id) => id !== m.id) : [...sel, m.id];
    if (on) {
      // Quitar un módulo quita lo que lo necesita.
      const drop = new Set([m.id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const x of mods) if (x.needs && drop.has(x.needs) && !drop.has(x.id)) { drop.add(x.id); grew = true; }
      }
      next = next.filter((id) => !drop.has(id));
    }
    const closed = closeSelection(quote, next);
    setSel(closed);
    save(closed, fast);
  };
  // "Todo": marca todos los módulos (si ya están todos, vuelve a lo que arranca marcado).
  const toggleAll = () => {
    if (!open || !BD) return;
    const next = allOn ? closeSelection(quote, defaultSelection(quote)) : mods.map((m) => m.id);
    setSel(next);
    save(next, fast);
    setHover('all');
  };
  const toggleFast = () => {
    if (!open) return;
    setFast(!fast);
    save(sel, !fast);
    setHover('xp');
  };

  // Totales y tiempo.
  const money = (n: number) => formatMoney(n, quote.currency, lang);
  const X = !!XP && fast;
  const base = modulesTotal(quote, sel);
  // Con todo marcado se descuenta el pct (redondeado); el express se calcula sobre el precio de lista.
  const allOn = !!BD && mods.length > 0 && mods.every((m) => sel.includes(m.id));
  const bRound = BD?.round || 1;
  const disc = allOn ? base - Math.round((base * (1 - BD!.pct)) / bRound) * bRound : 0;
  const xpAmt = X ? Math.round(base * (XP!.cost - 1)) : 0;
  const total = base - disc + xpAmt;
  const allPct = BD ? Math.round(BD.pct * 100) : 0;
  const picked = mods.filter((m) => sel.includes(m.id));
  const hours = picked.reduce((s, m) => s + (m.hours || 0), 0);
  const calHours = X ? hours * XP!.time : hours;
  const week = quote.hoursPerWeek || 35;
  const days = Math.max(1, Math.ceil(calHours / (week / 5)));
  const weeks = Math.max(0.5, Math.round((calHours / week) * 2) / 2);
  const locale = lang === 'es' ? 'es-AR' : 'en-US';
  const weeksText = t(weeks === 1 ? 'bWeek' : 'bWeeks', { w: weeks.toLocaleString(locale) });
  const extras = picked.filter((m) => !m.required);
  const allHours = mods.reduce((s, m) => s + (m.hours || 0), 0) || 1;
  const baseHours = picked.filter((m) => m.required).reduce((s, m) => s + (m.hours || 0), 0);
  const xpPct = XP ? Math.round((XP.cost - 1) * 100) : 0;

  const groups = (quote.groups || []).filter((g) => mods.some((m) => m.group === g.id));
  const cols = columns(groups, mods);
  const gridRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    fitRows(el);
    const ro = new ResizeObserver(() => fitRows(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols.length, mods.length]);
  const baseGroup = groups.find((g) => mods.some((m) => m.group === g.id && m.required));
  const baseLabel = baseGroup ? baseGroup.title.split(' · ')[0] : t('bIncluded');
  // En el bloque del total: solo qué eligió y cuántos días hábiles.
  const pickText = [
    baseLabel + (extras.length ? ` + ${t(extras.length === 1 ? 'bMods' : 'bModsPl', { n: extras.length })}` : ''),
    t('bDays', { d: days }),
  ].join(' · ');

  // Detalle del módulo bajo el mouse o con foco.
  const [hover, setHover] = useState<string | null>(null);
  const hm = hover && hover !== 'xp' && hover !== 'all' ? byId.get(hover) : undefined;

  const [termsOpen, setTermsOpen] = useState(false);
  const [note, setNote] = useState('');
  const [ask, setAsk] = useState<QuoteStatus | null>(null);
  // En el celular se responde desde un panel que sube desde abajo.
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const decide = async (status: QuoteStatus | null) => {
    if (!status) return;
    setBusy(true);
    setError('');
    const who = actor ? actor.slice(0, 160) : email;
    const clean = note.trim().slice(0, 2000);
    try {
      await updateDoc(doc(firebase().db, 'items', quote.id), {
        status,
        decidedBy: who,
        decidedAt: serverTimestamp(),
        selection: sel,
        decidedTotal: total,
        ...(XP ? { decidedExpress: X } : {}),
        ...(clean ? { decisionNote: clean } : {}),
        ...(actor && quote.shareToken ? { decisionToken: quote.shareToken } : {}),
      });
      setLocal({ status, selection: sel, decidedTotal: total, decidedBy: who, decisionNote: clean || undefined, decidedExpress: X });
      try { localStorage.removeItem(KEY); localStorage.removeItem(`${KEY}-x`); } catch { /* sin storage */ }
      notifyFer(
        `Presupuesto ${status === 'accepted' ? 'ACEPTADO' : 'no por ahora'}: ${quote.heading || quote.title}`,
        who || user?.displayName || '',
        actor ? '' : email,
        [
          `Proyecto: ${projectName || quote.heading || quote.projectId}`,
          `Total: ${money(total)} ${quote.currency} · ${weeksText} · ${days} días hábiles`,
          X ? `Express: sí (+${xpPct} %)` : '',
          allOn ? `Todo: −${allPct} % (−${money(disc)})` : '',
          `Módulos extra: ${extras.length ? extras.map((m) => m.title).join(', ') : 'ninguno'}`,
          clean ? `Comentario: ${clean}` : '',
        ].filter(Boolean).join('\n'),
      );
      setAsk(null);
      setSheetOpen(false);
    } catch (e) {
      console.error(e);
      setError(t('bError'));
    } finally {
      setBusy(false);
    }
  };

  const heading = quote.heading || projectName || quote.title;
  const sub = [
    quote.heading || projectName ? (forName ? t('bFor', { title: quote.title, name: forName }) : quote.title) : forName || '',
    t('bFixed', { cur: quote.currency }),
  ].filter(Boolean).join(' · ');

  return (
    <div className={cn('bq bq-page', inShell && 'in-shell')}>
      <header className="bq-top">
        {lead}
        <div className="bq-ttl">
          <h1>{heading}</h1>
          <p>{sub}</p>
        </div>
        {XP && (
          <button
            type="button"
            className="bq-xp"
            aria-pressed={X}
            disabled={!open}
            onClick={toggleFast}
            onMouseEnter={() => setHover('xp')}
            onFocus={() => setHover('xp')}
            onMouseLeave={() => setHover(null)}
          >
            <span className="sw" aria-hidden="true"><i /></span>
            <span><b>Express</b><small>{t('bExpressSub', { pct: xpPct })}</small></span>
          </button>
        )}
        {BD && (
          <button
            type="button"
            className="bq-xp bq-all"
            aria-pressed={allOn}
            disabled={!open}
            onClick={toggleAll}
            onMouseEnter={() => setHover('all')}
            onFocus={() => setHover('all')}
            onMouseLeave={() => setHover(null)}
          >
            <span className="sw" aria-hidden="true"><i /></span>
            <span><b>{t('bAll')}</b><small>{t('bAllSub', { pct: allPct })}</small></span>
          </button>
        )}
        {!!quote.terms?.length && (
          <button type="button" className="bq-ghost" onClick={() => setTermsOpen(true)}>{t('bTerms')}</button>
        )}
        <div className="bq-tot" aria-live="polite">
          <div>
            <div className="k">{t('bTotal')}</div>
            <div className="big num">{money(decided && typeof q.decidedTotal === 'number' ? q.decidedTotal : total)}</div>
          </div>
          <div className="sep" aria-hidden="true" />
          <div>
            <div className="k">{t('bTime')}</div>
            <div className="big num">{weeksText}</div>
          </div>
          <div className="meta num">
            <span>{pickText}</span>
            <div className="bq-tl" aria-hidden="true" title={t('bTimeBar')}>
              <i className="b" style={{ width: `${(baseHours / allHours) * 100}%` }} />
              <i className="x" style={{ width: `${((hours - baseHours) / allHours) * 100}%` }} />
            </div>
          </div>
        </div>
      </header>

      <p className="bq-mhint">{t('bHintM')}</p>
      {XP && (
        <button type="button" className="bq-mxp" aria-pressed={X} disabled={!open} onClick={toggleFast}>
          <span className="sw" aria-hidden="true"><i /></span>
          <span className="tx">
            <b>Express · {t('bExpressSub', { pct: xpPct })}</b>
            {XP.explain && <small>{XP.explain}</small>}
          </span>
        </button>
      )}
      {BD && (
        <button type="button" className="bq-mxp bq-all" aria-pressed={allOn} disabled={!open} onClick={toggleAll}>
          <span className="sw" aria-hidden="true"><i /></span>
          <span className="tx">
            <b>{t('bAll')} · −{allPct} %</b>
            <small>{BD.label || t('bAllPick', { pct: allPct })}</small>
          </span>
        </button>
      )}

      <div className={cn('bq-detail', hover === 'xp' && 'xpon')} aria-live="polite">
        {hover === 'xp' && XP ? (
          <><b>Express</b><span className="txt">{XP.explain || t('bExpressPick', { pct: xpPct })}</span></>
        ) : hover === 'all' && BD ? (
          <><b>{t('bAll')} · −{allPct} %</b><span className="txt">{BD.label || t('bAllPick', { pct: allPct })}</span></>
        ) : hm ? (
          <>
            <b>{hm.title}</b>
            {hm.detail && <span className="txt">{hm.detail}</span>}
            {hm.needs && byId.get(hm.needs) && <span className="note">{t('bNeeds', { name: byId.get(hm.needs)!.title })}</span>}
            {hm.note && <span className="note">{hm.note}</span>}
          </>
        ) : (
          <><Info aria-hidden="true" /><span className="txt">{t('bHint')}</span></>
        )}
      </div>

      <main ref={gridRef} className="bq-grid" onMouseLeave={() => setHover(null)}>
        {cols.map((col, ci) => (
          <div key={ci} className="bq-col">
            {col.map((g) => {
              const gm = mods.filter((m) => m.group === g.id);
              const sum = gm.filter((m) => sel.includes(m.id)).reduce((s, m) => s + m.amount, 0);
              return (
                <section key={g.id} className="bq-grp" aria-labelledby={`g-${g.id}`} style={{ order: groups.indexOf(g) }}>
                  <div className="bq-gh">
                    <h2 id={`g-${g.id}`} title={g.intro}>{g.title}</h2>
                    {g.tag && <span className={cn('bq-tag', g.tone || 'opt')}>{g.tag}</span>}
                    <span className="sub num">{sum ? money(sum) : ''}</span>
                  </div>
                  {g.intro && <p className="bq-gi">{g.intro}</p>}
                  <table>
                    <tbody>
                      {gm.map((m) => {
                        const on = sel.includes(m.id);
                        return (
                          <tr
                            key={m.id}
                            id={`r-${m.id}`}
                            className={cn('m', on ? 'on' : 'off', m.required && 'req', !open && 'locked')}
                            role="checkbox"
                            aria-checked={on}
                            aria-disabled={m.required || !open}
                            tabIndex={0}
                            onClick={() => toggle(m)}
                            onKeyDown={(e) => {
                              if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(m); }
                            }}
                            onMouseEnter={() => setHover(m.id)}
                            onFocus={() => setHover(m.id)}
                          >
                            <td className="c">
                              <span className="box" aria-hidden="true"><Check strokeWidth={3.4} /></span>
                            </td>
                            <td className="n">
                              <span className="nm">{m.title}</span>
                              {m.detail && <span className="dt">{m.detail}</span>}
                              <span className="mt">
                                {[
                                  m.needs && byId.get(m.needs) ? t('bNeeds', { name: byId.get(m.needs)!.title }) : '',
                                  m.note || '',
                                ].filter(Boolean).join(' · ')}
                              </span>
                            </td>
                            <td className="p num">{money(m.amount)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </section>
              );
            })}
          </div>
        ))}
      </main>

      {decided ? (
        <div className={cn('bq-bar done', q.status === 'accepted' ? 'ok' : 'no')} role="status">
          <span className="flex items-center gap-2 font-semibold">
            {q.status === 'accepted' ? <CheckCircle2 className="h-4 w-4 text-live" /> : <XIcon className="h-4 w-4" />}
            {q.status === 'accepted' ? t('bDoneAccepted') : t('bDoneRejected')}
          </span>
          <span className="text-xs text-muted-foreground">
            {q.decidedBy ? t('bAnsweredBy', { who: q.decidedBy }) : ''}
            {q.decisionNote ? ` · “${q.decisionNote}”` : ''}
          </span>
        </div>
      ) : open ? (
        <div className="bq-bar bq-d" role="group" aria-label={t('bAnswerTitle')}>
          <input className="note" type="text" maxLength={2000} placeholder={t('bComment')} aria-label={t('decisionNote')}
            value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="button" className="bq-btn ok" onClick={() => setAsk('accepted')}>
            <Check strokeWidth={3} aria-hidden="true" />{t('bAccept')}
          </button>
          <button type="button" className="bq-btn" onClick={() => setAsk('rejected')}>
            <XIcon aria-hidden="true" />{t('bNotNow')}
          </button>
        </div>
      ) : null}

      {!!quote.terms?.length && (
        <section className="bq-mterms" aria-labelledby="bq-mterms-t">
          <h2 id="bq-mterms-t">{t('bTerms')}</h2>
          {quote.terms.map((x) => (
            <div key={x.title} className="bq-term">
              <h3>{x.title}</h3>
              <TermBody text={x.body} />
            </div>
          ))}
        </section>
      )}

      {quote.closing && (
        <p className="bq-close">
          {quote.closingTitle && <b>{quote.closingTitle}: </b>}
          {quote.closing}
        </p>
      )}

      <div className="bq-dock" aria-live="polite">
        <div className="sum">
          <b className="num">
            {money(decided && typeof q.decidedTotal === 'number' ? q.decidedTotal : total)}
            {X && <i className="xb">Express</i>}
            {allOn && <i className="xb ab">−{allPct} %</i>}
          </b>
          <span>{weeksText} · {t('bDays', { d: days })}</span>
        </div>
        {open ? (
          <button type="button" className="go" onClick={() => setSheetOpen(true)}>{t('bRespond')}</button>
        ) : decided ? (
          <span className={cn('st', q.status === 'accepted' ? 'ok' : 'no')}>
            {q.status === 'accepted' ? <Check strokeWidth={3} aria-hidden="true" /> : null}
            {q.status === 'accepted' ? t('bStAccepted') : t('bStRejected')}
          </span>
        ) : null}
      </div>

      <Sheet open={sheetOpen} onOpenChange={(o) => !busy && setSheetOpen(o)}>
        <SheetContent side="bottom" className="bq bq-sheet">
          <SheetHeader className="text-left">
            <SheetTitle className="font-headline text-xl">{t('bAnswerTitle')}</SheetTitle>
            <SheetDescription>{t('bSheetSub')}</SheetDescription>
          </SheetHeader>
          <dl className="bq-sum">
            <div><dt>{t('bPicked')}</dt><dd>{pickText.split(' · ')[0]}</dd></div>
            {!!extras.length && <div className="ex"><dd>{extras.map((m) => m.title).join(' · ')}</dd></div>}
            <div><dt>{t('bTime')}</dt><dd>{weeksText} · {t('bDays', { d: days })}</dd></div>
            {allOn && <div><dt>{t('bAll')} · −{allPct} %</dt><dd>−{money(disc)}</dd></div>}
            {X && <div><dt>Express</dt><dd>+{money(xpAmt)}</dd></div>}
            <div className="tt"><dt>{t('bTotal')}</dt><dd className="num">{money(total)} {quote.currency}</dd></div>
          </dl>
          <textarea className="bq-ta" rows={3} maxLength={2000} placeholder={t('bComment')} aria-label={t('decisionNote')}
            value={note} onChange={(e) => setNote(e.target.value)} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="bq-acts">
            <button type="button" className="bq-btn ok" disabled={busy} onClick={() => decide('accepted')}>
              <Check strokeWidth={3} aria-hidden="true" />{t('bAccept')}
            </button>
            <button type="button" className="bq-btn" disabled={busy} onClick={() => decide('rejected')}>
              <XIcon aria-hidden="true" />{t('bNotNow')}
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{t('bTerms')}</DialogTitle></DialogHeader>
          <div className="bq-terms">
            {(quote.terms || []).map((x) => (
              <div key={x.title} className="bq-term">
                <h3>{x.title}</h3>
                <TermBody text={x.body} />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!ask} onOpenChange={(o) => !o && !busy && setAsk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ask === 'accepted' ? t('bConfirmAccept', { total: money(total) }) : t('bConfirmReject')}</AlertDialogTitle>
            <AlertDialogDescription>
              {ask === 'accepted' && (
                <span className="mb-2 block">
                  {pickText.split(' · ')[0]} · {weeksText}{X ? ` · ${t('bExpressPick', { pct: xpPct })}` : ''}
                </span>
              )}
              {t('confirmText')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); decide(ask); }}>
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
