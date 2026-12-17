'use client';

// Link privado: responde un cuestionario o un presupuesto por módulos sin cuenta. Quien tiene
// el link puede abrirlo, así que el token es largo y aleatorio, y Fer lo puede desactivar desde el admin.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { LinkIcon } from 'lucide-react';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { QuestionnaireForm } from '@/components/portal/questionnaire-form';
import { ModularQuote } from '@/components/portal/modular-quote';
import { firebase } from '@/lib/firebase';
import { usePortalT } from '@/lib/portal/i18n';
import { isModular, type Answers, type QuestionnaireItem, type QuoteItem, type Share } from '@/lib/portal/types';

type State =
  | { status: 'loading' }
  | { status: 'off' }
  | { status: 'questionnaire'; share: Share; item: QuestionnaireItem; answers: Answers | null }
  | { status: 'quote'; share: Share; item: QuoteItem };

export default function SharedLinkPage() {
  const { t } = usePortalT();
  const { token } = useParams<{ token: string }>();
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { db } = firebase();
        const s = await getDoc(doc(db, 'shares', token));
        if (!s.exists() || s.data().active !== true) throw new Error('off');
        const share = { id: s.id, ...s.data() } as Share;
        const i = await getDoc(doc(db, 'items', share.itemId));
        if (!i.exists()) throw new Error('off');
        const data = { id: i.id, ...i.data() } as QuestionnaireItem | QuoteItem;
        if (data.kind === 'quote') {
          // Un borrador o un presupuesto común no se muestran por link.
          if (!isModular(data) || data.status === 'draft') throw new Error('off');
          if (alive) setState({ status: 'quote', share, item: data });
          return;
        }
        const a = await getDoc(doc(db, 'answers', share.itemId)).catch(() => null);
        if (alive) setState({ status: 'questionnaire', share, item: data, answers: a?.exists() ? (a.data() as Answers) : null });
      } catch {
        // Token inexistente, desactivado o sin permiso: para quien lo abre es lo mismo.
        if (alive) setState({ status: 'off' });
      }
    })();
    return () => { alive = false; };
  }, [token]);

  const hello = (label?: string) =>
    label ? (
      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-live">
        <LinkIcon className="h-3.5 w-3.5" />
        {t('linkHello', { name: label })}
      </p>
    ) : null;

  // El presupuesto va a pantalla completa, sin la barra de arriba, para que entre sin scroll.
  if (state.status === 'quote') {
    return (
      <ModularQuote
        quote={state.item}
        canDecide
        actor={`${state.share.label || 'Link'} · link`}
        forName={state.share.label}
        lead={<Image src="/branding/logo-primary.png" alt="Fer Soliz" width={46} height={46} className="bq-logo" priority />}
      />
    );
  }

  return (
    <PortalShell area={t('linkArea')}>
      {state.status === 'loading' && <PageLoading />}
      {state.status === 'off' && (
        <div className="container mx-auto max-w-xl px-4 py-20">
          <EmptyState title={t('linkOffTitle')} text={t('linkOffText')} />
        </div>
      )}
      {state.status === 'questionnaire' && (
        <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
          <QuestionnaireForm
            item={state.item}
            initial={state.answers}
            actor={`${state.share.label || 'Link'} · link`}
            header={
              <div className="mb-6">
                {hello(state.share.label)}
                <h1 className="mt-3 font-headline text-4xl font-bold tracking-tight text-balance md:text-5xl">{state.item.title}</h1>
                <p className="mt-3 max-w-2xl text-muted-foreground">{t('linkIntro')}</p>
              </div>
            }
          />
        </div>
      )}
    </PortalShell>
  );
}
