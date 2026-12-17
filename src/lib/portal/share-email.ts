// Emails que acompañan el link privado de un cuestionario o un presupuesto. Los manda Fer desde su correo.
// Sin dependencias, para poder usarlo también desde scripts.

export interface ShareEmailInput {
  /** Nombre de quien lo recibe, tal como figura en el link. */
  name: string;
  projectName: string;
  title: string;
  url: string;
  questions: number;
  sections: number;
}

function minutes(questions: number) {
  // ~20 segundos por pregunta de opción múltiple, redondeado a múltiplos de 5.
  return Math.max(5, Math.ceil((questions * 20) / 60 / 5) * 5);
}

export function shareEmail({ name, projectName, title, url, questions, sections }: ShareEmailInput) {
  const first = name.trim().split(/\s+/)[0] || '';
  const subject = `${projectName} · ${title}`;
  const body = [
    `Hola${first ? ` ${first}` : ''}:`,
    '',
    `Para avanzar con ${projectName} necesito cerrar algunas definiciones de alcance y de negocio antes de enviarte la propuesta final.`,
    '',
    `Preparé un cuestionario de ${questions} preguntas de opción múltiple, organizadas en ${sections} secciones. Lleva unos ${minutes(questions)} minutos. En cada pregunta marqué la opción que recomiendo y el motivo; si ninguna se ajusta, puedes elegir «Lo hablamos» o dejar un comentario.`,
    '',
    'Puedes responderlo aquí:',
    url,
    '',
    '• No necesitas crear una cuenta.',
    '• Las respuestas se guardan solas, así que puedes completarlo en partes desde el mismo enlace.',
    '• Al terminar, toca «Enviar respuestas a Fer» y me llegan en el momento.',
    '• El enlace es personal; te pido que no lo reenvíes.',
    '',
    'Con tus respuestas te envío la propuesta con el alcance, el cronograma por hitos y el presupuesto.',
    '',
    'Cualquier duda, responde a este correo.',
    '',
    'Saludos,',
    '',
    'Fer Soliz',
    'Desarrollo de producto',
    'https://www.fersoliz.dev',
  ].join('\n');
  return { subject, body };
}

export interface QuoteEmailInput {
  name: string;
  projectName: string;
  title: string;
  url: string;
  /** Total de lo que arranca marcado (lo incluido). */
  base: string;
  /** Cuántos módulos opcionales puede sumar. */
  optional: number;
  validUntil?: string;
}

// Email que acompaña el link de un presupuesto por módulos.
export function quoteEmail({ name, projectName, title, url, base, optional, validUntil }: QuoteEmailInput) {
  const first = name.trim().split(/\s+/)[0] || '';
  const subject = `${projectName} · ${title}`;
  const until = validUntil
    ? new Date(`${validUntil}T12:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const body = [
    `Hola${first ? ` ${first}` : ''}:`,
    '',
    `Te comparto el presupuesto de ${projectName}.`,
    '',
    `Lo armé por módulos. Lo incluido ya está marcado y suma ${base}.${optional ? ` Además hay ${optional} módulos opcionales, cada uno con su precio, que puedes sumar ahora o más adelante. El total se actualiza a medida que los marcas.` : ''}`,
    '',
    'Puedes verlo y responder aquí:',
    url,
    '',
    '• No necesitas crear una cuenta.',
    '• Al final eliges «Acepto el presupuesto» o «No por ahora», con un comentario si quieres cambiar algo.',
    '• Tu respuesta me llega en el momento.',
    '• El enlace es personal; te pido que no lo reenvíes.',
    ...(until ? ['', `Los precios son válidos hasta el ${until}.`] : []),
    '',
    'Si prefieres verlo juntos, coordinamos una llamada corta.',
    '',
    'Saludos,',
    '',
    'Fer Soliz',
    'Desarrollo de producto',
    'https://www.fersoliz.dev',
  ].join('\n');
  return { subject, body };
}

/** Abre el redactor de Gmail con el correo armado (la cuenta activa en el navegador lo envía). */
export function gmailComposeUrl(to: string[], subject: string, body: string) {
  const p = new URLSearchParams({ view: 'cm', fs: '1', to: to.join(','), su: subject, body });
  return `https://mail.google.com/mail/?${p.toString()}`;
}

/** El mismo correo para cualquier otro programa (mailto). */
export function mailtoUrl(to: string[], subject: string, body: string) {
  const q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return `mailto:${to.map(encodeURIComponent).join(',')}?${q}`;
}
