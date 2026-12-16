'use client';

import Link from 'next/link';
import { useState } from 'react';
import { collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { ArrowRight, Inbox, Mail, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdminPage, AdminShell } from '@/components/admin/gate';
import { ClientDialog } from '@/components/admin/client-dialog';
import { EmptyState, PageLoading } from '@/components/portal/shell';
import { firebase } from '@/lib/firebase';
import { useLiveQuery } from '@/lib/portal/hooks';
import { WIZARD, wizardLabel } from '@/lib/portal/quote-wizard';
import { byNewest, type Client, type Lead, type LeadStatus, type Project } from '@/lib/portal/types';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

const LEAD_STATUS: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: 'Nuevo', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  contacted: { label: 'Contactado', cls: 'bg-primary/10 text-foreground' },
  won: { label: 'Ganado', cls: 'bg-live/15 text-live' },
  lost: { label: 'Perdido', cls: 'bg-muted text-muted-foreground' },
};

const fmt = (l: Lead) =>
  l.createdAt ? l.createdAt.toDate().toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

function LeadCard({ lead, onCreateClient }: { lead: Lead; onCreateClient: (l: Lead) => void }) {
  const { db } = firebase();
  const st = LEAD_STATUS[lead.status] || LEAD_STATUS.new;
  const isContact = !lead.answers || Object.keys(lead.answers).length === 0;
  return (
    <article className="rounded-2xl border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-headline text-lg font-semibold">{lead.name}</h3>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{isContact ? 'Contacto' : 'Cotización'}</span>
            {lead.company && <span className="text-sm text-muted-foreground">· {lead.company}</span>}
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', st.cls)}>{st.label}</span>
          </div>
          <a href={`mailto:${lead.email}`} className="text-sm text-muted-foreground hover:text-foreground">{lead.email}</a>
          <p className="text-xs text-muted-foreground">{fmt(lead)} · {lead.lang === 'en' ? 'inglés' : 'español'}</p>
        </div>
        <Select value={lead.status} onValueChange={(v) => updateDoc(doc(db, 'leads', lead.id), { status: v })}>
          <SelectTrigger className="w-[150px]" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(LEAD_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {!isContact && <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {WIZARD.map((s) => (
          <div key={s.id}>
            <dt className="text-xs text-muted-foreground">{s.es}</dt>
            <dd className="font-medium">{wizardLabel(s.id, lead.answers?.[s.id]) || '—'}</dd>
          </div>
        ))}
      </dl>}
      {lead.details && <p className="mt-4 rounded-xl bg-muted/50 p-3 text-sm whitespace-pre-line">{lead.details}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild className="gap-1.5">
          <a href={`mailto:${lead.email}?subject=${encodeURIComponent('Tu plataforma')}`}><Mail className="h-4 w-4" />Responder</a>
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onCreateClient(lead)}>
          <UserPlus className="h-4 w-4" />Crear cliente
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="gap-1.5 text-muted-foreground"
          onClick={() => confirm(`¿Borrar el pedido de ${lead.name}?`) && deleteDoc(doc(db, 'leads', lead.id))}
        >
          <Trash2 className="h-4 w-4" />Borrar
        </Button>
      </div>
    </article>
  );
}

function Dashboard() {
  const router = useRouter();
  const { db } = firebase();
  const clients = useLiveQuery<Client>(() => collection(db, 'clients'), []);
  const projects = useLiveQuery<Project>(() => collection(db, 'projects'), []);
  const leads = useLiveQuery<Lead>(() => collection(db, 'leads'), []);
  const [dialog, setDialog] = useState<{ open: boolean; prefill?: { name?: string; company?: string; emails?: string[] } }>({ open: false });

  const newLeads = leads.data.filter((l) => l.status === 'new').length;
  const countFor = (id: string) => projects.data.filter((p) => p.clientId === id).length;

  return (
    <AdminPage>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-live">Admin</p>
          <h1 className="mt-1 font-headline text-4xl font-bold tracking-tight">Clientes y pedidos</h1>
        </div>
        <Button onClick={() => setDialog({ open: true })} className="gap-2"><Plus className="h-4 w-4" />Nuevo cliente</Button>
      </div>

      <Tabs defaultValue={newLeads ? 'leads' : 'clients'} className="mt-8">
        <TabsList>
          <TabsTrigger value="clients" className="gap-2"><Users className="h-4 w-4" />Clientes <span className="tabular-nums opacity-60">{clients.data.length}</span></TabsTrigger>
          <TabsTrigger value="leads" className="gap-2">
            <Inbox className="h-4 w-4" />Pedidos
            {newLeads > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">{newLeads}</span>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clients" className="mt-6">
          {clients.loading ? <PageLoading /> : !clients.data.length ? (
            <EmptyState title="Todavía no hay clientes" text="Crea uno y agrégale los correos que pueden entrar al portal.">
              <Button onClick={() => setDialog({ open: true })}>Nuevo cliente</Button>
            </EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {[...clients.data].sort(byNewest).map((c) => (
                <Link key={c.id} href={`/admin/c/${c.id}`} className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-headline text-lg font-semibold">{c.company || c.name}</h3>
                      {c.company && <p className="text-sm text-muted-foreground">{c.name}</p>}
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {countFor(c.id)} proyecto(s) · {c.emails?.length || 0} correo(s) con acceso
                  </p>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="leads" className="mt-6 space-y-4">
          {leads.loading ? <PageLoading /> : !leads.data.length ? (
            <EmptyState title="Sin pedidos" text="Los mensajes de contacto y las cotizaciones aparecen aquí. También se envía un aviso por correo cuando EmailJS está disponible." />
          ) : (
            [...leads.data].sort(byNewest).map((l) => (
              <LeadCard key={l.id} lead={l} onCreateClient={(lead) => setDialog({ open: true, prefill: { name: lead.name, company: lead.company, emails: [lead.email] } })} />
            ))
          )}
        </TabsContent>
      </Tabs>

      <ClientDialog
        open={dialog.open}
        prefill={dialog.prefill}
        onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))}
        onSaved={(id) => router.push(`/admin/c/${id}`)}
      />
    </AdminPage>
  );
}

export default function AdminHome() {
  return (
    <AdminShell>
      <Dashboard />
    </AdminShell>
  );
}
