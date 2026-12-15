// Email que acompaña el link privado de un cuestionario. Lo manda Fer desde su correo.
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
    'https://fersoliz.vercel.app',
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
