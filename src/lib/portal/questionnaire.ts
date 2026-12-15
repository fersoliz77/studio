import type { Section } from './types';

// Valida y normaliza las secciones de un cuestionario (JSON pegado o importado).
export function parseSections(input: unknown): { sections: Section[]; error?: string } {
  if (!Array.isArray(input)) return { sections: [], error: 'Tiene que ser una lista de secciones.' };
  const seen = new Set<string>();
  const sections: Section[] = [];
  for (const [si, s] of input.entries()) {
    if (!s || typeof s !== 'object') return { sections: [], error: `La sección ${si + 1} no es válida.` };
    const sec = s as Record<string, unknown>;
    if (typeof sec.title !== 'string' || !Array.isArray(sec.qs)) {
      return { sections: [], error: `La sección ${si + 1} necesita "title" y "qs".` };
    }
    const qs = [];
    for (const [qi, q] of (sec.qs as unknown[]).entries()) {
      const qq = q as Record<string, unknown>;
      const where = `Sección ${si + 1}, pregunta ${qi + 1}`;
      if (!qq || typeof qq.title !== 'string') return { sections: [], error: `${where}: falta "title".` };
      const id = typeof qq.id === 'string' && qq.id ? qq.id : `s${si + 1}q${qi + 1}`;
      if (seen.has(id)) return { sections: [], error: `${where}: el id "${id}" está repetido.` };
      seen.add(id);
      const type = qq.type === 'many' ? 'many' : 'one';
      if (!Array.isArray(qq.opts) || qq.opts.length < 1) return { sections: [], error: `${where}: necesita "opts".` };
      const opts = (qq.opts as Record<string, unknown>[]).map((o) => ({
        t: String(o?.t ?? ''),
        ...(o?.d ? { d: String(o.d) } : {}),
        ...(o?.rec ? { rec: true } : {}),
        ...(o?.why ? { why: String(o.why) } : {}),
      }));
      if (opts.some((o) => !o.t)) return { sections: [], error: `${where}: hay una opción sin texto ("t").` };
      qs.push({
        id,
        type,
        title: qq.title,
        ...(qq.ctx ? { ctx: String(qq.ctx) } : {}),
        ...(qq.hint ? { hint: String(qq.hint) } : {}),
        opts,
      } as Section['qs'][number]);
    }
    sections.push({
      id: typeof sec.id === 'string' && sec.id ? sec.id : `s${si + 1}`,
      title: sec.title,
      ...(sec.intro ? { intro: String(sec.intro) } : {}),
      qs,
    });
  }
  if (!sections.length) return { sections: [], error: 'No hay secciones.' };
  return { sections };
}

// Acepta un JSON de secciones o un HTML de cuestionario como los de prodel
// (los que tienen "var SECTIONS = [...];" adentro).
export function importQuestionnaire(text: string): { sections: Section[]; title?: string; error?: string } {
  const trimmed = text.trim();
  try {
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const data = JSON.parse(trimmed);
      const list = Array.isArray(data) ? data : data.sections;
      const r = parseSections(list);
      return { ...r, title: Array.isArray(data) ? undefined : data.title };
    }
    const start = trimmed.indexOf('var SECTIONS = ');
    if (start < 0) return { sections: [], error: 'No encontré "var SECTIONS = [" en el archivo.' };
    const from = trimmed.indexOf('[', start);
    const end = trimmed.indexOf('];', from);
    const json = trimmed.slice(from, end + 1);
    const titleMatch = trimmed.match(/<title>([^<]*)<\/title>/i);
    return { ...parseSections(JSON.parse(json)), title: titleMatch?.[1]?.trim() };
  } catch {
    return { sections: [], error: 'No se pudo leer: el JSON no es válido.' };
  }
}

export const SAMPLE_SECTIONS: Section[] = [
  {
    id: 'alcance',
    title: 'Alcance',
    intro: 'Qué entra en esta etapa.',
    qs: [
      {
        id: 'a1',
        type: 'one',
        title: '¿Qué incluye esta etapa?',
        ctx: 'Contexto opcional para que se entienda la pregunta.',
        opts: [
          { t: 'Solo el MVP', rec: true, why: 'Llega antes a producción.' },
          { t: 'MVP + migración de datos' },
        ],
      },
      {
        id: 'a2',
        type: 'many',
        title: '¿Qué accesos me puedes dar ya?',
        opts: [{ t: 'Repo' }, { t: 'Hosting' }, { t: 'Dominio' }],
      },
    ],
  },
];
