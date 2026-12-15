'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PortalShell, PageLoading, EmptyState } from '@/components/portal/shell';
import { RequireSession } from '@/components/portal/login';
import { QuestionnaireForm } from '@/components/portal/questionnaire-form';
import { useLiveDoc } from '@/lib/portal/hooks';
import { usePortalT } from '@/lib/portal/i18n';
import type { Answers, Project, QuestionnaireItem } from '@/lib/portal/types';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { firebase } from '@/lib/firebase';

function View({ projectId, itemId }: { projectId: string; itemId: string }) {
  const { t } = usePortalT();
  const item = useLiveDoc<QuestionnaireItem>(`items/${itemId}`);
  const project = useLiveDoc<Project>(`projects/${projectId}`);
  // Las respuestas se leen una sola vez: después las maneja el formulario y las guarda solo.
  const [answers, setAnswers] = useState<{ loaded: boolean; data: Answers | null }>({ loaded: false, data: null });
  useEffect(() => {
    getDoc(doc(firebase().db, 'answers', itemId))
      .then((s) => setAnswers({ loaded: true, data: s.exists() ? (s.data() as Answers) : null }))
      .catch(() => setAnswers({ loaded: true, data: null }));
  }, [itemId]);

  if (item.loading || !answers.loaded) return <PageLoading />;
  if (!item.data || item.data.kind !== 'questionnaire') {
    return <div className="container mx-auto max-w-3xl px-4 py-16"><EmptyState title={t('notFound')} /></div>;
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <QuestionnaireForm
        item={item.data}
        initial={answers.data}
        projectName={project.data?.name}
        header={
          <div className="mb-6">
            <Link href={`/portal/${projectId}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              {project.data?.name || t('back')}
            </Link>
            <h1 className="mt-4 font-headline text-4xl font-bold tracking-tight text-balance md:text-5xl">{item.data.title}</h1>
          </div>
        }
      />
    </div>
  );
}

export default function QuestionnairePage() {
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
