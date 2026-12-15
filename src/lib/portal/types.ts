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
}

export interface QuestionnaireItem extends ItemBase {
  kind: 'questionnaire';
  intro?: string;
  sections: Section[];
  /** Token del link privado activo (shares/{token}), si lo hay. */
  shareToken?: string;
}

/** Link privado para responder un cuestionario sin cuenta. El id del documento es el token. */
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

export function quoteTotal(q: Pick<QuoteItem, 'lines'>) {
  return (q.lines || []).reduce((s, l) => s + (Number(l.amount) || 0), 0);
}

export function formatMoney(n: number, currency: string, lang: string) {
  return new Intl.NumberFormat(lang === 'es' ? 'es-AR' : 'en-US', {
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
