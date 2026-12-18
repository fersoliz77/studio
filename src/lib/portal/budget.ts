import type { QuoteFact, QuoteGroup, QuoteItem, QuoteModule, QuoteTerm } from './types';

// Presupuesto por módulos: el cliente marca qué quiere y responde si acepta.
// Se importa de un HTML como prodel/presupuesto-backplate-orders.html (trae "var BUDGET = {...};")
// o de su JSON.

export type BudgetData = Pick<
  QuoteItem,
  'intro' | 'groups' | 'modules' | 'terms' | 'facts' | 'hoursPerWeek' | 'depositPct' | 'heading' | 'express' | 'bundle' | 'closing' | 'closingTitle'
> & {
  title?: string;
  currency?: 'USD' | 'ARS';
  validUntil?: string;
};

const str = (v: unknown, max = 4000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function parseBudget(input: unknown): { budget?: BudgetData; error?: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Tiene que ser un objeto con "groups" y "modules".' };
  const d = input as Record<string, unknown>;
  if (!Array.isArray(d.groups) || !d.groups.length) return { error: 'Faltan los grupos ("groups").' };
  if (!Array.isArray(d.modules) || !d.modules.length) return { error: 'Faltan los módulos ("modules").' };

  const groups: QuoteGroup[] = [];
  for (const [i, g] of (d.groups as Record<string, unknown>[]).entries()) {
    const id = str(g?.id, 40);
    const title = str(g?.title, 200);
    if (!id || !title) return { error: `El grupo ${i + 1} necesita "id" y "title".` };
    if (groups.some((x) => x.id === id)) return { error: `El grupo "${id}" está repetido.` };
    const tone = g.tone === 'rec' || g.tone === 'ask' ? g.tone : 'opt';
    groups.push({ id, title, ...(str(g.intro) ? { intro: str(g.intro) } : {}), ...(str(g.tag, 60) ? { tag: str(g.tag, 60) } : {}), tone });
  }

  const modules: QuoteModule[] = [];
  for (const [i, m] of (d.modules as Record<string, unknown>[]).entries()) {
    const where = `Módulo ${i + 1}`;
    const id = str(m?.id, 40);
    const title = str(m?.title, 200);
    if (!id || !title) return { error: `${where}: necesita "id" y "title".` };
    if (modules.some((x) => x.id === id)) return { error: `${where}: el id "${id}" está repetido.` };
    if (!groups.some((g) => g.id === m.group)) return { error: `${where}: el grupo "${String(m.group)}" no existe.` };
    const amount = Number(m.amount);
    if (!Number.isFinite(amount) || amount < 0) return { error: `${where}: "amount" tiene que ser un número.` };
    const hours = Number(m.hours);
    modules.push({
      id,
      group: String(m.group),
      title,
      amount,
      ...(str(m.detail) ? { detail: str(m.detail) } : {}),
      ...(Number.isFinite(hours) && hours > 0 ? { hours } : {}),
      ...(m.required ? { required: true } : {}),
      ...(m.preselected ? { preselected: true } : {}),
      ...(str(m.needs, 40) ? { needs: str(m.needs, 40) } : {}),
      ...(str(m.note, 400) ? { note: str(m.note, 400) } : {}),
    });
  }
  for (const m of modules) {
    if (m.needs && !modules.some((x) => x.id === m.needs)) return { error: `"${m.title}" necesita "${m.needs}", que no existe.` };
  }
  if (modules.length > 100) return { error: 'Hasta 100 módulos.' };

  const terms: QuoteTerm[] = Array.isArray(d.terms)
    ? (d.terms as Record<string, unknown>[]).map((t) => ({ title: str(t?.title, 200), body: str(t?.body) })).filter((t) => t.title && t.body)
    : [];
  const facts: QuoteFact[] = Array.isArray(d.facts)
    ? (d.facts as Record<string, unknown>[])
        .map((f) => ({ label: str(f?.label, 80), value: str(f?.value, 30), ...(str(f?.was, 30) ? { was: str(f.was, 30) } : {}) }))
        .filter((f) => f.label && f.value)
    : [];
  const hoursPerWeek = Number(d.hoursPerWeek);
  const depositPct = Number(d.depositPct);
  const validUntil = str(d.validUntil, 10);
  const x = d.express as Record<string, unknown> | undefined;
  const xTime = Number(x?.time);
  const xCost = Number(x?.cost);
  const express = x && typeof x === 'object' && xTime > 0 && xTime < 1 && xCost >= 1 && xCost <= 3
    ? { time: xTime, cost: xCost, ...(str(x.explain, 600) ? { explain: str(x.explain, 600) } : {}) }
    : undefined;
  const bd = d.bundle as Record<string, unknown> | undefined;
  const bPct = Number(bd?.pct);
  const bRound = Number(bd?.round);
  const bundle = bd && typeof bd === 'object' && bPct > 0 && bPct <= 0.5
    ? {
        pct: bPct,
        ...(Number.isFinite(bRound) && bRound >= 1 && bRound <= 1000 ? { round: Math.round(bRound) } : {}),
        ...(str(bd.label, 400) ? { label: str(bd.label, 400) } : {}),
      }
    : undefined;
  return {
    budget: {
      ...(str(d.title, 200) ? { title: str(d.title, 200) } : {}),
      ...(str(d.intro) ? { intro: str(d.intro) } : {}),
      ...(str(d.heading, 120) ? { heading: str(d.heading, 120) } : {}),
      ...(express ? { express } : {}),
      ...(bundle ? { bundle } : {}),
      ...(str(d.closing, 1200) ? { closing: str(d.closing, 1200) } : {}),
      ...(str(d.closingTitle, 80) ? { closingTitle: str(d.closingTitle, 80) } : {}),
      ...(d.currency === 'ARS' || d.currency === 'USD' ? { currency: d.currency } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(validUntil) ? { validUntil } : {}),
      ...(Number.isFinite(hoursPerWeek) && hoursPerWeek > 0 ? { hoursPerWeek } : {}),
      ...(Number.isFinite(depositPct) && depositPct >= 0 && depositPct <= 100 ? { depositPct } : {}),
      groups,
      modules,
      terms,
      facts,
    },
  };
}

/** Busca el objeto que sigue a "var BUDGET = " respetando strings y llaves anidadas. */
function extractObject(text: string, marker: string) {
  const at = text.indexOf(marker);
  if (at < 0) return null;
  const from = text.indexOf('{', at);
  let depth = 0;
  let inStr = false;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return text.slice(from, i + 1);
  }
  return null;
}

export function importBudget(text: string): { budget?: BudgetData; error?: string } {
  const trimmed = text.trim();
  try {
    const json = trimmed.startsWith('{') ? trimmed : extractObject(trimmed, 'var BUDGET = ');
    if (!json) return { error: 'No encontré "var BUDGET = {" en el archivo.' };
    return parseBudget(JSON.parse(json));
  } catch {
    return { error: 'No se pudo leer: el JSON no es válido.' };
  }
}
