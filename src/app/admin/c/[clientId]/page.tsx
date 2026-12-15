'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { collection, deleteDoc, doc, query, where } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminPage, AdminShell } from '@/components/admin/gate';
import { ClientDialog } from '@/components/admin/client-dialog';
import { ProjectDialog } from '@/components/admin/project-dialog';
import { ProjectStatusBadge } from '@/components/portal/badges';
import { EmptyState, PageLoading } from '@/components/portal/shell';
import { firebase } from '@/lib/firebase';
import { useLiveDoc, useLiveQuery } from '@/lib/portal/hooks';
import { byNewest, type Client, type Project } from '@/lib/portal/types';

function ClientView({ clientId }: { clientId: string }) {
  const router = useRouter();
  const { db } = firebase();
  const client = useLiveDoc<Client>(`clients/${clientId}`);
  const projects = useLiveQuery<Project>(() => query(collection(db, 'projects'), where('clientId', '==', clientId)), [clientId]);
  const [editClient, setEditClient] = useState(false);
  const [newProject, setNewProject] = useState(false);

  if (client.loading) return <PageLoading />;
  const c = client.data;
  if (!c) return <AdminPage><EmptyState title="No existe este cliente" /></AdminPage>;

  const remove = async () => {
    if (projects.data.length) return alert('Primero borra o mueve sus proyectos.');
    if (!confirm(`¿Borrar el cliente ${c.company || c.name}?`)) return;
    await deleteDoc(doc(db, 'clients', c.id));
    router.push('/admin');
  };

  return (
    <AdminPage>
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Clientes
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-headline text-4xl font-bold tracking-tight">{c.company || c.name}</h1>
          {c.company && <p className="mt-1 text-muted-foreground">{c.name}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setEditClient(true)}><Pencil className="h-4 w-4" />Editar</Button>
          <Button variant="ghost" className="gap-2 text-muted-foreground" onClick={remove}><Trash2 className="h-4 w-4" />Borrar</Button>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Correos con acceso al portal</p>
        {c.emails?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {c.emails.map((e) => <span key={e} className="rounded-full border bg-muted/40 px-3 py-1 text-sm">{e}</span>)}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nadie todavía. Agrega correos en “Editar”.</p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Para invitar: mándales el link <span className="font-mono">fersoliz.vercel.app/portal</span>; entran con Google o crean su cuenta con ese correo.
        </p>
      </div>

      <div className="mt-10 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Proyectos</h2>
        <Button size="sm" className="gap-2" onClick={() => setNewProject(true)}><Plus className="h-4 w-4" />Nuevo proyecto</Button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {projects.loading ? <PageLoading /> : !projects.data.length ? (
          <div className="sm:col-span-2"><EmptyState title="Sin proyectos" text="Crea uno para empezar a compartir presupuestos, preguntas y documentos." /></div>
        ) : (
          [...projects.data].sort(byNewest).map((p) => (
            <Link key={p.id} href={`/admin/p/${p.id}`} className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-headline text-lg font-semibold">{p.name}</h3>
                <ProjectStatusBadge status={p.status} />
              </div>
              {p.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.summary}</p>}
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  {p.visibility === 'private' && <><EyeOff className="h-3.5 w-3.5" />Oculto al cliente</>}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))
        )}
      </div>

      <ClientDialog open={editClient} onOpenChange={setEditClient} client={c} />
      <ProjectDialog open={newProject} onOpenChange={setNewProject} clientId={c.id} onSaved={(id) => router.push(`/admin/p/${id}`)} />
    </AdminPage>
  );
}

export default function AdminClientPage() {
  const { clientId } = useParams<{ clientId: string }>();
  return (
    <AdminShell>
      <ClientView clientId={clientId} />
    </AdminShell>
  );
}
