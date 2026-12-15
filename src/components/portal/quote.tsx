'use client';

import { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CheckCircle2, XCircle, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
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
import { firebase } from '@/lib/firebase';
import { useAuth } from '@/lib/portal/auth';
import { usePortalT } from '@/lib/portal/i18n';
import { notifyFer } from '@/lib/portal/notify';
import { formatMoney, quoteTotal, type QuoteItem } from '@/lib/portal/types';
import { cn } from '@/lib/utils';

export function QuoteStatusBadge({ status, admin = false }: { status: QuoteItem['status']; admin?: boolean }) {
  const { t } = usePortalT();
  const map = {
    draft: { cls: 'bg-muted text-muted-foreground', Icon: Clock3 },
    sent: { cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', Icon: Clock3 },
    accepted: { cls: 'bg-live/15 text-live', Icon: CheckCircle2 },
    rejected: { cls: 'bg-destructive/10 text-destructive', Icon: XCircle },
  } as const;
  const { cls, Icon } = map[status] || map.draft;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', cls)}>
      <Icon className="h-3.5 w-3.5" />
      {admin && status === 'sent' ? t('quote_sent_admin') : t(`quote_${status}`)}
    </span>
  );
}

export function QuoteView({ quote, projectName, canDecide }: { quote: QuoteItem; projectName?: string; canDecide: boolean }) {
  const { t, lang } = usePortalT();
  const { email, user } = useAuth();
  const [decision, setDecision] = useState<'accepted' | 'rejected' | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const total = quoteTotal(quote);
  const money = (n: number) => formatMoney(n, quote.currency, lang);

  const decide = async () => {
    if (!decision) return;
    setBusy(true);
    try {
      await updateDoc(doc(firebase().db, 'items', quote.id), {
        status: decision,
        decidedBy: email,
        decidedAt: serverTimestamp(),
        ...(note.trim() ? { decisionNote: note.trim().slice(0, 2000) } : {}),
      });
      notifyFer(
        `Presupuesto ${decision === 'accepted' ? 'ACEPTADO' : 'rechazado'}: ${quote.title}`,
        user?.displayName || email,
        email,
        `Proyecto: ${projectName || quote.projectId}\nTotal: ${money(total)}${note.trim() ? `\nComentario: ${note.trim()}` : ''}`,
      );
    } finally {
      setBusy(false);
      setDecision(null);
    }
  };

  return (
    <div className="rounded-2xl border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-headline text-xl font-semibold">{quote.title}</h3>
          {quote.validUntil && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t('validUntil')}: {new Date(`${quote.validUntil}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>
        <QuoteStatusBadge status={quote.status} />
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="py-2 pr-4 font-semibold">{t('concept')}</th>
              <th className="py-2 text-right font-semibold">{t('amount')}</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((l, i) => (
              <tr key={i} className="border-b last:border-0 align-top">
                <td className="py-3 pr-4">
                  <p className="font-medium">{l.concept}</p>
                  {l.detail && <p className="mt-0.5 text-muted-foreground whitespace-pre-line">{l.detail}</p>}
                </td>
                <td className="py-3 text-right tabular-nums whitespace-nowrap">{money(Number(l.amount) || 0)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-4 font-semibold">{t('total')}</td>
              <td className="pt-4 text-right font-headline text-2xl font-bold tabular-nums">{money(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {quote.notes && <p className="mt-5 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground whitespace-pre-line">{quote.notes}</p>}

      {quote.decidedBy && quote.status !== 'sent' && (
        <p className="mt-4 text-xs text-muted-foreground">
          {t('decidedBy', { email: quote.decidedBy })}
          {quote.decisionNote ? ` · “${quote.decisionNote}”` : ''}
        </p>
      )}

      {canDecide && quote.status === 'sent' && (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => setDecision('accepted')} className="gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {t('accept')}
          </Button>
          <Button variant="outline" onClick={() => setDecision('rejected')}>
            {t('reject')}
          </Button>
        </div>
      )}

      <AlertDialog open={!!decision} onOpenChange={(o) => !o && setDecision(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{decision === 'accepted' ? t('confirmAccept') : t('confirmReject')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmText')}</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea placeholder={t('decisionNote')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); decide(); }}>
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
