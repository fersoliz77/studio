'use client';

import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc, deleteField } from 'firebase/firestore';
import { Plus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { firebase } from '@/lib/firebase';
import { importQuestionnaire, parseSections, SAMPLE_SECTIONS } from '@/lib/portal/questionnaire';
import { importBudget, parseBudget, type BudgetData } from '@/lib/portal/budget';
import {
  countQuestions,
  defaultSelection,
  formatMoney,
  modulesTotal,
  quoteTotal,
  type Item,
  type ItemKind,
  type QuoteLine,
  type QuoteStatus,
  type Section,
} from '@/lib/portal/types';

export const KIND_LABEL: Record<ItemKind, string> = {
  quote: 'Presupuesto',
  questionnaire: 'Cuestionario',
  doc: 'Documento',
  note: 'Nota',
};

const QUOTE_STATUS: Record<QuoteStatus, string> = {
  draft: 'Borrador (el cliente no lo ve)',
  sent: 'Enviado: espera respuesta',
  accepted: 'Aceptado',
  rejected: 'Rechazado',
};

const MAX_HTML = 900 * 1024;

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

export function ItemEditor({
  open,
  onOpenChange,
  kind,
  item,
  clientId,
  projectId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: ItemKind;
  item?: Item | null;
  clientId: string;
  projectId: string;
}) {
  const [title, setTitle] = useState('');
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // presupuesto
  const [currency, setCurrency] = useState<'USD' | 'ARS'>('USD');
  const [lines, setLines] = useState<QuoteLine[]>([{ concept: '', amount: 0 }]);
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [status, setStatus] = useState<QuoteStatus>('draft');
  // presupuesto por módulos (se importa del HTML con "var BUDGET")
  const [modular, setModular] = useState(false);
  const [budgetJson, setBudgetJson] = useState('');
  // cuestionario
  const [intro, setIntro] = useState('');
  const [json, setJson] = useState('');
  // documento
  const [description, setDescription] = useState('');
  const [html, setHtml] = useState('');
  const [htmlName, setHtmlName] = useState('');
  const [url, setUrl] = useState('');
  // nota
  const [body, setBody] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setTitle(item?.title || '');
    setShared(item ? item.visibility === 'client' : kind !== 'note');
    if (kind === 'quote') {
      const q = item?.kind === 'quote' ? item : null;
      setCurrency(q?.currency || 'USD');
      setLines(q?.lines?.length ? q.lines : [{ concept: '', amount: 0 }]);
      setNotes(q?.notes || '');
      setValidUntil(q?.validUntil || '');
      setStatus(q?.status || 'draft');
      setModular(!!q?.modules?.length);
      setBudgetJson(
        q?.modules?.length
          ? JSON.stringify({
              intro: q.intro, hoursPerWeek: q.hoursPerWeek, depositPct: q.depositPct, heading: q.heading,
              express: q.express, bundle: q.bundle, closing: q.closing, closingTitle: q.closingTitle,
              facts: q.facts, groups: q.groups, modules: q.modules, terms: q.terms,
            }, null, 2)
          : '',
      );
    }
    if (kind === 'questionnaire') {
      const q = item?.kind === 'questionnaire' ? item : null;
      setIntro(q?.intro || '');
      setJson(JSON.stringify(q?.sections || SAMPLE_SECTIONS, null, 2));
    }
    if (kind === 'doc') {
      const d = item?.kind === 'doc' ? item : null;
      setDescription(d?.description || '');
      setHtml(d?.html || '');
      setHtmlName(d?.html ? 'documento actual' : '');
      setUrl(d?.url || '');
    }
    if (kind === 'note') setBody(item?.kind === 'note' ? item.body : '');
  }, [open, item, kind]);

  const parsed = useMemo(() => {
    if (kind !== 'questionnaire') return { sections: [] as Section[] };
    try {
      return parseSections(JSON.parse(json));
    } catch {
      return { sections: [] as Section[], error: 'El JSON no es válido.' };
    }
  }, [json, kind]);

  const budget = useMemo((): { budget?: BudgetData; error?: string } => {
    if (kind !== 'quote' || !modular) return {};
    try {
      return parseBudget(JSON.parse(budgetJson));
    } catch {
      return { error: 'El JSON no es válido.' };
    }
  }, [budgetJson, kind, modular]);

  const importFile = async (file?: File | null) => {
    if (!file) return;
    const text = await readFile(file);
    if (kind === 'quote') {
      const r = importBudget(text);
      if (r.error || !r.budget) return setError(r.error || 'No se pudo leer el presupuesto.');
      setError('');
      const { title: t, currency: c, validUntil: v, ...rest } = r.budget;
      setModular(true);
      setBudgetJson(JSON.stringify(rest, null, 2));
      if (c) setCurrency(c);
      if (v) setValidUntil(v);
      if (!title && t) setTitle(t);
      return;
    }
    if (kind === 'questionnaire') {
      const r = importQuestionnaire(text);
      if (r.error) return setError(r.error);
      setError('');
      setJson(JSON.stringify(r.sections, null, 2));
      if (!title && r.title) setTitle(r.title.replace(/\s*·.*$/, ''));
    } else {
      if (new Blob([text]).size > MAX_HTML) return setError('El HTML pesa más de 900 KB: súbelo a Drive y usa el link.');
      setError('');
      setHtml(text);
      setHtmlName(file.name);
      if (!title) setTitle(text.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() || file.name.replace(/\.html?$/i, ''));
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Falta el título.');
    let data: Record<string, unknown> = {
      title: title.trim(),
      visibility: shared ? 'client' : 'private',
      updatedAt: serverTimestamp(),
    };
    if (kind === 'quote' && modular) {
      if (!budget.budget) return setError(budget.error || 'Revisa el presupuesto.');
      const b = budget.budget;
      data = {
        ...data, currency, validUntil, status, notes: notes.trim(), lines: [],
        intro: b.intro || '', groups: b.groups, modules: b.modules, terms: b.terms || [], facts: b.facts || [],
        ...(b.hoursPerWeek ? { hoursPerWeek: b.hoursPerWeek } : {}),
        ...(b.depositPct !== undefined ? { depositPct: b.depositPct } : {}),
        // Lo opcional se guarda si viene; si el presupuesto ya existía y no viene, se borra.
        ...Object.fromEntries(
          (['heading', 'express', 'bundle', 'closing', 'closingTitle'] as const)
            .filter((k) => b[k] !== undefined || item)
            .map((k) => [k, b[k] ?? deleteField()]),
        ),
      };
    } else if (kind === 'quote') {
      const clean = lines
        .map((l) => ({ concept: l.concept.trim(), ...(l.detail?.trim() ? { detail: l.detail.trim() } : {}), amount: Number(l.amount) || 0 }))
        .filter((l) => l.concept);
      if (!clean.length) return setError('Agrega al menos un concepto.');
      data = { ...data, currency, lines: clean, notes: notes.trim(), validUntil, status };
    }
    if (kind === 'questionnaire') {
      if (parsed.error) return setError(parsed.error);
      data = { ...data, intro: intro.trim(), sections: parsed.sections };
    }
    if (kind === 'doc') {
      if (!html && !url.trim()) return setError('Sube un HTML o pega un link.');
      data = {
        ...data,
        description: description.trim(),
        ...(html ? { html } : item ? { html: deleteField() } : {}),
        ...(url.trim() ? { url: url.trim() } : item ? { url: deleteField() } : {}),
      };
    }
    if (kind === 'note') {
      if (!body.trim()) return setError('La nota está vacía.');
      data = { ...data, body: body.trim() };
    }
    // Volver a "enviado" o "borrador" borra la respuesta anterior, así el cliente puede responder de nuevo.
    if (kind === 'quote' && item?.kind === 'quote' && (status === 'sent' || status === 'draft') && (item.status === 'accepted' || item.status === 'rejected')) {
      data = {
        ...data,
        decidedBy: deleteField(), decidedAt: deleteField(), decisionNote: deleteField(),
        selection: deleteField(), decidedTotal: deleteField(), decisionToken: deleteField(), decidedExpress: deleteField(),
      };
    }
    setBusy(true);
    try {
      const { db } = firebase();
      if (item) await updateDoc(doc(db, 'items', item.id), data);
      else await addDoc(collection(db, 'items'), { ...data, kind, clientId, projectId, createdAt: serverTimestamp() });
      onOpenChange(false);
    } catch (err) {
      setError(`No se pudo guardar (${(err as { code?: string }).code || 'error'}).`);
    } finally {
      setBusy(false);
    }
  };

  const total = quoteTotal({ lines });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        <form onSubmit={save} className="space-y-5 pb-10">
          <SheetHeader>
            <SheetTitle>{item ? `Editar ${KIND_LABEL[kind].toLowerCase()}` : `Nuevo ${KIND_LABEL[kind].toLowerCase()}`}</SheetTitle>
            <SheetDescription>
              {kind === 'note' ? 'Las notas arrancan privadas: son para ti salvo que las compartas.' : 'Decide abajo si el cliente lo ve.'}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-1.5">
            <Label htmlFor="i-title">Título</Label>
            <Input id="i-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          {kind === 'quote' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Moneda</Label>
                  <Select value={currency} onValueChange={(v) => setCurrency(v as 'USD' | 'ARS')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="USD">USD</SelectItem><SelectItem value="ARS">ARS</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="i-valid">Válido hasta</Label>
                  <Input id="i-valid" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Estado</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as QuoteStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(QUOTE_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-3">
                <span className="text-sm">
                  <span className="block font-medium">{modular ? 'Presupuesto por módulos' : 'Presupuesto con conceptos'}</span>
                  <span className="text-xs text-muted-foreground">
                    {modular ? 'El cliente marca los módulos opcionales y responde.' : 'O importa un HTML con módulos para que el cliente elija.'}
                  </span>
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-sm hover:bg-muted">
                  <Upload className="h-4 w-4" />Importar HTML de presupuesto
                  <input type="file" accept=".html,.htm,.json" className="sr-only" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
              {modular ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="i-budget">Módulos (JSON)</Label>
                    <Button type="button" variant="ghost" size="sm" onClick={() => { if (confirm('¿Pasar a conceptos? Se descartan los módulos.')) { setModular(false); setBudgetJson(''); } }}>
                      Usar conceptos
                    </Button>
                  </div>
                  <Textarea id="i-budget" value={budgetJson} onChange={(e) => setBudgetJson(e.target.value)} rows={16} className="font-mono text-xs" spellCheck={false} />
                  <p className={budget.error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                    {budget.error || (budget.budget
                      ? `${budget.budget.modules?.length} módulos en ${budget.budget.groups?.length} grupos · incluido ${formatMoney(modulesTotal(budget.budget, defaultSelection(budget.budget)), currency, 'es')} · todo ${formatMoney(modulesTotal(budget.budget, (budget.budget.modules || []).map((m) => m.id)), currency, 'es')}`
                      : '')}
                  </p>
                </div>
              ) : (
              <div className="space-y-2">
                <Label>Conceptos</Label>
                {lines.map((l, i) => (
                  <div key={i} className="rounded-xl border p-3">
                    <div className="flex gap-2">
                      <Input
                        aria-label={`Concepto ${i + 1}`}
                        placeholder="Hito 1 · Base, Auth y QuickBooks"
                        value={l.concept}
                        onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, concept: e.target.value } : x)))}
                      />
                      <Input
                        aria-label={`Monto ${i + 1}`}
                        type="number"
                        inputMode="decimal"
                        className="w-32 text-right"
                        value={Number.isFinite(l.amount) ? l.amount : 0}
                        onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value) } : x)))}
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label="Quitar" onClick={() => setLines(lines.filter((_, j) => j !== i))} disabled={lines.length === 1}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      aria-label={`Detalle ${i + 1}`}
                      placeholder="Detalle (opcional)"
                      className="mt-2 min-h-[56px]"
                      value={l.detail || ''}
                      onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)))}
                    />
                  </div>
                ))}
                <div className="flex items-center justify-between">
                  <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setLines([...lines, { concept: '', amount: 0 }])}>
                    <Plus className="h-4 w-4" />Agregar concepto
                  </Button>
                  <span className="font-headline text-xl font-bold tabular-nums">{formatMoney(total, currency, 'es')}</span>
                </div>
              </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="i-notes">Condiciones y notas</Label>
                <Textarea id="i-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Forma de pago, garantía, qué no incluye…" />
              </div>
            </>
          )}

          {kind === 'questionnaire' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="i-intro">Introducción</Label>
                <Textarea id="i-intro" value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="i-json">Preguntas (JSON)</Label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-muted">
                    <Upload className="h-4 w-4" />Importar HTML o JSON
                    <input type="file" accept=".html,.htm,.json" className="sr-only" onChange={(e) => importFile(e.target.files?.[0])} />
                  </label>
                </div>
                <Textarea id="i-json" value={json} onChange={(e) => setJson(e.target.value)} rows={16} className="font-mono text-xs" spellCheck={false} />
                <p className={parsed.error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                  {parsed.error || `${parsed.sections.length} sección(es), ${countQuestions(parsed.sections)} pregunta(s). Cada pregunta: id, type ("one" o "many"), title, ctx, opts [{ t, d, rec, why }].`}
                </p>
              </div>
            </>
          )}

          {kind === 'doc' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="i-desc">Descripción</Label>
                <Input id="i-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="rounded-xl border p-4">
                <Label>Archivo HTML (hasta 900 KB)</Label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-muted">
                    <Upload className="h-4 w-4" />Elegir archivo
                    <input type="file" accept=".html,.htm" className="sr-only" onChange={(e) => importFile(e.target.files?.[0])} />
                  </label>
                  <span className="text-sm text-muted-foreground">{htmlName || 'Ninguno'}</span>
                  {html && <Button type="button" variant="ghost" size="sm" onClick={() => { setHtml(''); setHtmlName(''); }}>Quitar</Button>}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Se muestra aislado: sus scripts no pueden tocar el portal.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-url">O un link (Drive, Figma, PDF…)</Label>
                <Input id="i-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
              </div>
            </>
          )}

          {kind === 'note' && (
            <div className="space-y-1.5">
              <Label htmlFor="i-body">Nota</Label>
              <Textarea id="i-body" value={body} onChange={(e) => setBody(e.target.value)} rows={10} />
            </div>
          )}

          <label className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
            <span className="text-sm">
              <span className="block font-medium">Visible para el cliente</span>
              <span className="text-xs text-muted-foreground">
                {kind === 'quote' && status === 'draft' ? 'Un borrador no se muestra aunque esté visible.' : 'Si está apagado, solo lo ves tú.'}
              </span>
            </span>
            <Switch checked={shared} onCheckedChange={setShared} />
          </label>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={busy}>{item ? 'Guardar' : 'Crear'}</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
