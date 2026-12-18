import type { Timestamp } from 'firebase/firestore';

export type Visibility = 'client' | 'private';
export type ProjectStatus = 'proposal' | 'active' | 'paused' | 'done';
export type ItemKind = 'quote' | 'questionnaire' | 'doc' | 'note';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected';
export type LeadStatus = 'new' | 'contacted' | 'won' | 'lost';

export interface Client {
  id: string;
  name: string;
  company?: string;
  emails: string[];
  createdAt?: Timestamp | null;
}

export interface Project {
  id: string;
  clientId: string;
  name: string;
  summary?: string;
  status: ProjectStatus;
  visibility: Visibility;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuoteLine {
  concept: string;
  detail?: string;
  amount: number;
}

export interface QuestionOption {
  t: string;
  d?: string;
  rec?: boolean;
  why?: string;
}

export interface Question {
  id: string;
  type: 'one' | 'many';
  title: string;
  ctx?: string;
  hint?: string;
  opts: QuestionOption[];
}

export interface Section {
  id: string;
  title: string;
  intro?: string;
  qs: Question[];
}

interface ItemBase {
  id: string;
  clientId: string;
  projectId: string;
  kind: ItemKind;
  title: string;
  visibility: Visibility;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

/** Grupo de módulos de un presupuesto por módulos (por ejemplo "MVP" o "Fase 2"). */
export interface QuoteGroup {
  id: string;
  title: string;
  intro?: string;
  tag?: string;
  tone?: 'rec' | 'ask' | 'opt';
}

/** Módulo que el cliente puede sumar o quitar. Los "required" van siempre. */
export interface QuoteModule {
  id: string;
  group: string;
  title: string;
  detail?: string;
  amount: number;
  hours?: number;
  required?: boolean;
  preselected?: boolean;
  /** id de otro módulo que este necesita. */
  needs?: string;
  note?: string;
}

export interface QuoteTerm {
  title: string;
  body: string;
}

export interface QuoteFact {
  label: string;
  value: string;
  was?: string;
}

/** Opción express: menos tiempo por un recargo (time 0.5 = mitad; cost 1.3 = +30 %). */
export interface QuoteExpress {
  time: number;
  cost: number;
  explain?: string;
}

/** Descuento si el cliente marca todos los módulos (pct 0.1 = −10 %; round 50 = redondea a $50). */
export interface QuoteBundle {
  pct: number;
  round?: number;
  label?: string;
}

export interface QuoteItem extends ItemBase {
  kind: 'quote';
  currency: 'USD' | 'ARS';
  lines: QuoteLine[];
  notes?: string;
  validUntil?: string;
  status: QuoteStatus;
  decidedBy?: string;
  decidedAt?: Timestamp | null;
  decisionNote?: string;
  // Presupuesto por módulos (si hay módulos, reemplazan a "lines").
  intro?: string;
  groups?: QuoteGroup[];
  modules?: QuoteModule[];
  terms?: QuoteTerm[];
  facts?: QuoteFact[];
  hoursPerWeek?: number;
  depositPct?: number;
  /** Título grande de la página (por ejemplo el nombre del producto). */
  heading?: string;
  express?: QuoteExpress;
  bundle?: QuoteBundle;
  /** Nota al pie, con su título en negrita. */
  closing?: string;
  closingTitle?: string;
  /** Módulos que eligió el cliente al responder. */
  selection?: string[];
  /** Total de lo elegido al momento de responder (con el recargo express si lo eligió). */
  decidedTotal?: number;
  /** Si eligió la opción express. */
  decidedExpress?: boolean;
  /** Token del link privado activo (shares/{token}), si lo hay. */
  shareToken?: string;
  /** Copia del token con que se respondió desde el link. */
  decisionToken?: string;
}

export interface QuestionnaireItem extends ItemBase {
  kind: 'questionnaire';
  intro?: string;
  sections: Section[];
  /** Token del link privado activo (shares/{token}), si lo hay. */
  shareToken?: string;
}

/** Link privado para responder un cuestionario o un presupuesto sin cuenta. El id del documento es el token. */
export interface Share {
  id: string;
  itemId: string;
  projectId: string;
  clientId: string;
  /** Nombre de quien lo recibe; firma las respuestas. */
  label: string;
  active: boolean;
  createdAt?: Timestamp | null;
}

export interface DocItem extends ItemBase {
  kind: 'doc';
  description?: string;
  html?: string;
  url?: string;
}

export interface NoteItem extends ItemBase {
  kind: 'note';
  body: string;
}

export type Item = QuoteItem | QuestionnaireItem | DocItem | NoteItem;

export const TALK = '__talk__';

export interface Answers {
  clientId: string;
  answers: Record<string, string | string[]>;
  comments: Record<string, string>;
  updatedBy: string;
  updatedAt?: Timestamp | null;
  submittedAt?: Timestamp | null;
  submittedBy?: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  company?: string;
  answers: Record<string, string | string[]>;
  details?: string;
  lang?: 'es' | 'en';
  createdAt?: Timestamp | null;
  status: LeadStatus;
}

export function isModular(q: Pick<QuoteItem, 'modules'>) {
  return !!q.modules?.length;
}

/** Lo que arranca marcado: los obligatorios y los preseleccionados (con lo que necesiten). */
export function defaultSelection(q: Pick<QuoteItem, 'modules'>) {
  return closeSelection(q, (q.modules || []).filter((m) => m.required || m.preselected).map((m) => m.id));
}

/** Suma los obligatorios y lo que necesita cada módulo elegido; descarta ids que ya no existen. */
export function closeSelection(q: Pick<QuoteItem, 'modules'>, ids: string[]) {
  const mods = q.modules || [];
  const byId = new Map(mods.map((m) => [m.id, m]));
  const set = new Set(ids.filter((id) => byId.has(id)));
  mods.forEach((m) => m.required && set.add(m.id));
  let grew = true;
  while (grew) {
    grew = false;
    for (const id of [...set]) {
      const need = byId.get(id)?.needs;
      if (need && byId.has(need) && !set.has(need)) { set.add(need); grew = true; }
    }
  }
  return mods.filter((m) => set.has(m.id)).map((m) => m.id);
}

export function modulesTotal(q: Pick<QuoteItem, 'modules'>, ids: string[]) {
  const set = new Set(ids);
  return (q.modules || []).filter((m) => set.has(m.id)).reduce((s, m) => s + (Number(m.amount) || 0), 0);
}

/** Total a mostrar: lo respondido si ya respondió; si no, lo que arranca marcado. */
export function quoteTotal(q: Partial<Pick<QuoteItem, 'lines' | 'modules' | 'selection' | 'decidedTotal'>>) {
  if (q.modules?.length) {
    if (typeof q.decidedTotal === 'number') return q.decidedTotal;
    return modulesTotal(q, q.selection?.length ? closeSelection(q, q.selection) : defaultSelection(q));
  }
  return (q.lines || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
}

export function formatMoney(n: number, currency: string, lang: string) {
  // Los dólares van como en EE. UU. ($18,305): así los leen los clientes de afuera.
  return new Intl.NumberFormat(lang === 'es' && currency !== 'USD' ? 'es-AR' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}

export function toMillis(t?: Timestamp | null) {
  return t ? t.toMillis() : Date.now();
}

export function byNewest<T extends { createdAt?: Timestamp | null }>(a: T, b: T) {
  return toMillis(b.createdAt) - toMillis(a.createdAt);
}

export function countQuestions(sections: Section[]) {
  return sections.reduce((n, s) => n + s.qs.length, 0);
}
