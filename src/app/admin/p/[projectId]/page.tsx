'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { collection, deleteDoc, doc, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import {
  ArrowLeft, ClipboardList, Eye, EyeOff, FileText, Link2, MessageSquareText, Pencil, Plus, Receipt, StickyNote, Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AdminPage, AdminShell } from '@/components/admin/gate';
import { ItemEditor, KIND_LABEL } from '@/components/admin/item-editor';
import { ProjectDialog } from '@/components/admin/project-dialog';
import { ShareDialog } from '@/components/admin/share-dialog';
import { ProjectStatusBadge } from '@/components/portal/badges';
import { QuoteStatusBadge } from '@/components/portal/quote';
import { EmptyState, PageLoading } from '@/components/portal/shell';
import { firebase } from '@/lib/firebase';
import { useLiveDoc, useLiveQuery } from '@/lib/portal/hooks';
import {
  byNewest, countQuestions, formatMoney, isModular, quoteTotal, type Answers, type Client, type Item, type ItemKind, type Project,
  type QuestionnaireItem, type QuoteItem,
} from '@/lib/portal/types';
import { cn } from '@/lib/utils';

const ICON: Record<ItemKind, typeof Receipt> = { quote: Receipt, questionnaire: ClipboardList, doc: FileText, note: StickyNote };

function AnswersBadge({ itemId, total }: { itemId: string; total: number }) {
  const a = useLiveDoc<Answers>(`answers/${itemId}`);
  if (!a.data) return <span className="text-xs text-muted-foreground">Sin respuestas</span>;
  const n = Object.values(a.data.answers || {}).filter((v) => (Array.isArray(v) ? v.length : v)).length;
  return (
    <span className={cn('text-xs', a.data.submittedAt ? 'font-semibold text-live' : 'text-muted-foreground')}>
      {n}/{total} respondidas{a.data.submittedAt ? ' · enviadas' : ''}
    </span>
  );
}

function ItemRow({ item, projectId, onEdit, onShare }: { item: Item; projectId: string; onEdit: () => void; onShare: () => void }) {
  const { db } = firebase();
  const Icon = ICON[item.kind];
  const shared = item.visibility === 'client';
  // Cuestionarios y presupuestos por módulos se pueden mandar por link privado.
  const linkable = item.kind === 'questionnaire' || (item.kind === 'quote' && isModular(item));
  const extras = item.kind === 'quote' && item.selection
    ? (item.modules || []).filter((m) => !m.required && item.selection!.includes(m.id))
    : [];
  return (
    <article className={cn('flex flex-col gap-4 rounded-2xl border bg-card p-4 md:flex-row md:items-center md:p-5', !shared && 'border-dashed')}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{KIND_LABEL[item.kind]}</span>
          {item.kind === 'quote' && <QuoteStatusBadge status={item.status} admin />}
          {linkable && item.shareToken && (
            <span className="inline-flex items-center gap-1 rounded-full bg-live/15 px-2 py-0.5 text-[11px] font-semibold text-live">
              <Link2 className="h-3 w-3" />Link activo
            </span>
          )}
        </div>
        <h3 className="mt-0.5 truncate font-semibold">{item.title}</h3>
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          {item.kind === 'quote' && <span className="tabular-nums">{formatMoney(quoteTotal(item), item.currency, 'es')}</span>}
          {item.kind === 'questionnaire' && <AnswersBadge itemId={item.id} total={countQuestions(item.sections || [])} />}
          {item.kind === 'doc' && <span>{item.html ? 'HTML' : 'Link'}</span>}
          {item.kind === 'note' && <span className="line-clamp-1">{item.body}</span>}
          {item.kind === 'quote' && isModular(item) && !item.decidedBy && <span>{(item.modules || []).length} módulos · lo incluido</span>}
          {item.kind === 'quote' && item.decidedBy && <span>Respondió {item.decidedBy}{item.decisionNote ? `: “${item.decisionNote}”` : ''}</span>}
          {item.kind === 'quote' && item.selection && (
            <span className="w-full">Eligió: lo incluido{extras.length ? ` + ${extras.map((m) => m.title).join(', ')}` : ' solamente'}</span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
          {shared ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {shared ? 'Visible' : 'Solo yo'}
          <Switch
            checked={shared}
            onCheckedChange={(v) => updateDoc(doc(db, 'items', item.id), { visibility: v ? 'client' : 'private', updatedAt: serverTimestamp() })}
            aria-label="Visible para el cliente"
          />
        </label>
        {linkable && (
          <Button size="sm" variant="outline" className="gap-1.5" onClick={onShare}>
            <Link2 className="h-4 w-4" />Link
          </Button>
        )}
        {item.kind === 'quote' && isModular(item) && (
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/portal/${projectId}/b/${item.id}`} target="_blank"><Eye className="h-4 w-4" />Ver</Link>
          </Button>
        )}
        {item.kind === 'questionnaire' && (
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/admin/p/${projectId}/a/${item.id}`}><MessageSquareText className="h-4 w-4" />Respuestas</Link>
          </Button>
        )}
        <Button size="icon" variant="ghost" aria-label="Editar" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Borrar"
          onClick={async () => {
            if (!confirm(`¿Borrar "${item.title}"?`)) return;
            await deleteDoc(doc(db, 'items', item.id));
            if (item.kind === 'questionnaire') await deleteDoc(doc(db, 'answers', item.id)).catch(() => undefined);
            if (linkable && item.shareToken) await deleteDoc(doc(db, 'shares', item.shareToken)).catch(() => undefined);
          }}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}

function ProjectAdmin({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { db } = firebase();
  const project = useLiveDoc<Project>(`projects/${projectId}`);
  const p = project.data;
  const client = useLiveDoc<Client>(p ? `clients/${p.clientId}` : null);
  const items = useLiveQuery<Item>(() => query(collection(db, 'items'), where('projectId', '==', projectId)), [projectId]);
  const [editor, setEditor] = useState<{ open: boolean; kind: ItemKind; item: Item | null }>({ open: false, kind: 'quote', item: null });
  const [editProject, setEditProject] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);

  if (project.loading) return <PageLoading />;
  if (!p) return <AdminPage><EmptyState title="No existe este proyecto" /></AdminPage>;

  const removeProject = async () => {
    if (items.data.length) return alert('Primero borra sus elementos.');
    if (!confirm(`¿Borrar el proyecto ${p.name}?`)) return;
    await deleteDoc(doc(db, 'projects', p.id));
    router.push(`/admin/c/${p.clientId}`);
  };

  const list = [...items.data].sort(byNewest);
  return (
    <AdminPage>
      <Link href={`/admin/c/${p.clientId}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />{client.data?.company || client.data?.name || 'Cliente'}
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline text-4xl font-bold tracking-tight">{p.name}</h1>
            <ProjectStatusBadge status={p.status} />
          </div>
          {p.summary && <p className="mt-2 max-w-2xl text-muted-foreground whitespace-pre-line">{p.summary}</p>}
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            {p.visibility === 'client' ? <><Eye className="h-3.5 w-3.5" />El cliente ve este proyecto</> : <><EyeOff className="h-3.5 w-3.5" />Oculto al cliente</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="gap-2"><Link href={`/portal/${p.id}`} target="_blank"><Eye className="h-4 w-4" />Ver como cliente</Link></Button>
          <Button variant="outline" className="gap-2" onClick={() => setEditProject(true)}><Pencil className="h-4 w-4" />Editar</Button>
          <Button variant="ghost" size="icon" aria-label="Borrar proyecto" onClick={removeProject}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Contenido</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Agregar</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(KIND_LABEL) as ItemKind[]).map((k) => {
              const Icon = ICON[k];
              return (
                <DropdownMenuItem key={k} onSelect={() => setEditor({ open: true, kind: k, item: null })} className="gap-2">
                  <Icon className="h-4 w-4" />{KIND_LABEL[k]}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-4 space-y-3">
        {items.loading ? <PageLoading /> : !list.length ? (
          <EmptyState title="Vacío" text="Agrega un presupuesto, un cuestionario, un documento o una nota privada." />
        ) : (
          list.map((i) => <ItemRow key={i.id} item={i} projectId={p.id} onEdit={() => setEditor({ open: true, kind: i.kind, item: i })} onShare={() => setShareId(i.id)} />)
        )}
      </div>

      <ItemEditor
        open={editor.open}
        onOpenChange={(o) => setEditor((e) => ({ ...e, open: o }))}
        kind={editor.kind}
        item={editor.item}
        clientId={p.clientId}
        projectId={p.id}
      />
      <ProjectDialog open={editProject} onOpenChange={setEditProject} clientId={p.clientId} project={p} />
      <ShareDialog
        open={!!shareId}
        onOpenChange={(o) => { if (!o) setShareId(null); }}
        item={(list.find((i) => i.id === shareId && (i.kind === 'questionnaire' || i.kind === 'quote')) as QuestionnaireItem | QuoteItem | undefined) ?? null}
        client={client.data}
        projectName={p.name}
      />
    </AdminPage>
  );
}

export default function AdminProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  return (
    <AdminShell>
      <ProjectAdmin projectId={projectId} />
    </AdminShell>
  );
}
