// Pruebas de firestore.rules contra el emulador.
// Correr con: npm run test:rules  (levanta el emulador, corre y lo apaga)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp, Timestamp,
} from 'firebase/firestore';

const ADMIN = 'admin@test.dev';

// Se prueba la plantilla con un admin de prueba.
const rules = readFileSync(new URL('../firestore.rules.template', import.meta.url), 'utf8')
  .replace('__ADMIN_EMAILS__', `['${ADMIN}']`);

let env;
const as = (email, verified = true) =>
  env.authenticatedContext(email.replace(/\W/g, '_'), { email, email_verified: verified }).firestore();
const anon = () => env.unauthenticatedContext().firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-portal',
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  });
});
after(async () => { await env?.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'clients/acme'), { name: 'Acme', emails: ['ana@acme.com', 'beto@acme.com'] });
    await setDoc(doc(db, 'clients/other'), { name: 'Other', emails: ['zoe@other.com'] });
    await setDoc(doc(db, 'projects/p1'), { clientId: 'acme', name: 'Portal', visibility: 'client' });
    await setDoc(doc(db, 'projects/p2'), { clientId: 'acme', name: 'Interno', visibility: 'private' });
    await setDoc(doc(db, 'items/quote'), { clientId: 'acme', projectId: 'p1', kind: 'quote', visibility: 'client', status: 'sent', total: 1000 });
    await setDoc(doc(db, 'items/draft'), { clientId: 'acme', projectId: 'p1', kind: 'quote', visibility: 'client', status: 'draft', total: 500 });
    await setDoc(doc(db, 'items/note'), { clientId: 'acme', projectId: 'p1', kind: 'note', visibility: 'private', body: 'secreto' });
    await setDoc(doc(db, 'items/q'), { clientId: 'acme', projectId: 'p1', kind: 'questionnaire', visibility: 'client' });
    await setDoc(doc(db, 'items/qPriv'), { clientId: 'acme', projectId: 'p1', kind: 'questionnaire', visibility: 'private' });
    await setDoc(doc(db, 'items/otherQuote'), { clientId: 'other', projectId: 'px', kind: 'quote', visibility: 'client', status: 'sent' });
  });
});

test('sin sesión no se lee nada', async () => {
  await assertFails(getDoc(doc(anon(), 'clients/acme')));
  await assertFails(getDoc(doc(anon(), 'items/quote')));
  await assertFails(getDoc(doc(anon(), 'adminProbe/check')));
});

test('el admin lee y escribe todo; nadie más pasa el probe', async () => {
  const db = as(ADMIN);
  await assertSucceeds(getDoc(doc(db, 'adminProbe/check')));
  await assertSucceeds(setDoc(doc(db, 'clients/new'), { name: 'Nuevo', emails: [] }));
  await assertSucceeds(getDoc(doc(db, 'items/note')));
  await assertSucceeds(deleteDoc(doc(db, 'items/note')));
  await assertFails(getDoc(doc(as('ana@acme.com'), 'adminProbe/check')));
  await assertFails(getDoc(doc(as(ADMIN, false), 'adminProbe/check')));
});

test('un cliente ve lo suyo compartido y nada privado ni de otro cliente', async () => {
  const db = as('ana@acme.com');
  await assertSucceeds(getDoc(doc(db, 'clients/acme')));
  await assertSucceeds(getDoc(doc(db, 'projects/p1')));
  await assertSucceeds(getDoc(doc(db, 'items/quote')));
  await assertFails(getDoc(doc(db, 'projects/p2')));
  await assertFails(getDoc(doc(db, 'items/note')));
  await assertFails(getDoc(doc(db, 'clients/other')));
  await assertFails(getDoc(doc(db, 'items/otherQuote')));
  await assertFails(setDoc(doc(db, 'projects/p1'), { clientId: 'acme', name: 'x', visibility: 'client' }));
});

test('el correo tiene que estar verificado y coincidir sin importar mayúsculas', async () => {
  await assertFails(getDoc(doc(as('ana@acme.com', false), 'items/quote')));
  await assertSucceeds(getDoc(doc(as('Ana@Acme.com'), 'items/quote')));
});

test('las consultas del cliente tienen que filtrar por cliente y visibilidad', async () => {
  const db = as('beto@acme.com');
  await assertSucceeds(getDocs(query(collection(db, 'clients'), where('emails', 'array-contains', 'beto@acme.com'))));
  await assertSucceeds(getDocs(query(collection(db, 'items'),
    where('clientId', '==', 'acme'), where('projectId', '==', 'p1'), where('visibility', '==', 'client'))));
  await assertFails(getDocs(query(collection(db, 'items'), where('clientId', '==', 'acme'))));
  await assertFails(getDocs(query(collection(db, 'items'),
    where('clientId', '==', 'other'), where('visibility', '==', 'client'))));
});

test('el cliente acepta o rechaza un presupuesto enviado y nada más', async () => {
  const db = as('ana@acme.com');
  await assertSucceeds(updateDoc(doc(db, 'items/quote'), {
    status: 'accepted', decidedBy: 'ana@acme.com', decidedAt: serverTimestamp(), decisionNote: 'Vamos',
  }));
  // ya no está "sent": no se puede volver a cambiar
  await assertFails(updateDoc(doc(db, 'items/quote'), {
    status: 'rejected', decidedBy: 'ana@acme.com', decidedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(db, 'items/draft'), {
    status: 'accepted', decidedBy: 'ana@acme.com', decidedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(as('zoe@other.com'), 'items/otherQuote'), {
    status: 'accepted', decidedBy: 'zoe@other.com', decidedAt: serverTimestamp(), total: 1,
  }));
  await assertFails(updateDoc(doc(as('zoe@other.com'), 'items/otherQuote'), {
    status: 'accepted', decidedBy: 'otra@persona.com', decidedAt: serverTimestamp(),
  }));
});

test('respuestas de cuestionario: solo miembros, solo compartidos, con forma válida', async () => {
  const ok = (email) => ({
    clientId: 'acme', answers: { a1: 'Sí' }, comments: {}, updatedBy: email, updatedAt: serverTimestamp(),
  });
  await assertSucceeds(setDoc(doc(as('ana@acme.com'), 'answers/q'), ok('ana@acme.com')));
  await assertSucceeds(getDoc(doc(as('beto@acme.com'), 'answers/q')));
  await assertSucceeds(setDoc(doc(as('beto@acme.com'), 'answers/q'), {
    ...ok('beto@acme.com'), submittedAt: Timestamp.now(), submittedBy: 'beto@acme.com',
  }));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/qPriv'), ok('ana@acme.com')));
  await assertFails(setDoc(doc(as('zoe@other.com'), 'answers/q'), ok('zoe@other.com')));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/q'), { ...ok('ana@acme.com'), extra: 1 }));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/q'), { ...ok('ana@acme.com'), clientId: 'other' }));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/quote'), ok('ana@acme.com')));
  await assertFails(getDoc(doc(as('zoe@other.com'), 'answers/q')));
});

test('link privado: sin cuenta se abre y se responde solo ese cuestionario', async () => {
  const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz123456';
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'items/qPriv'), { clientId: 'acme', projectId: 'p1', kind: 'questionnaire', visibility: 'private', shareToken: TOKEN });
    await setDoc(doc(db, 'shares/' + TOKEN), { itemId: 'qPriv', clientId: 'acme', projectId: 'p1', label: 'Angelo', active: true });
    // Un token falso apuntando a otro ítem no sirve.
    await setDoc(doc(db, 'items/note'), { clientId: 'acme', projectId: 'p1', kind: 'note', visibility: 'private', body: 'secreto', shareToken: TOKEN });
  });
  const db = anon();
  const ok = {
    clientId: 'acme', answers: { a1: 'Sí' }, comments: {}, updatedBy: 'Angelo · link',
    updatedAt: serverTimestamp(), shareToken: TOKEN,
  };
  await assertSucceeds(getDoc(doc(db, 'shares/' + TOKEN)));
  await assertSucceeds(getDoc(doc(db, 'items/qPriv')));
  await assertSucceeds(setDoc(doc(db, 'answers/qPriv'), ok));
  await assertSucceeds(getDoc(doc(db, 'answers/qPriv')));
  await assertSucceeds(setDoc(doc(db, 'answers/qPriv'), { ...ok, submittedAt: Timestamp.now(), submittedBy: 'Angelo · link' }));
  // Lo que no se puede: listar, adivinar otro token, tocar otro ítem o sumar campos.
  await assertFails(getDocs(collection(db, 'shares')));
  await assertFails(getDocs(query(collection(db, 'items'), where('clientId', '==', 'acme'))));
  await assertFails(getDoc(doc(db, 'shares/otro-token')));
  await assertFails(getDoc(doc(db, 'items/note')));
  await assertFails(getDoc(doc(db, 'items/q')));
  await assertFails(setDoc(doc(db, 'answers/qPriv'), { ...ok, shareToken: 'otro-token' }));
  await assertFails(setDoc(doc(db, 'answers/qPriv'), { ...ok, extra: 1 }));
  await assertFails(setDoc(doc(db, 'answers/q'), ok));
  await assertFails(getDocs(collection(db, 'answers')));
  // Desde el portal, el miembro firma con su propio correo (no puede hacerse pasar por otro).
  const member = { clientId: 'acme', answers: {}, comments: {}, updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(as('ana@acme.com'), 'answers/q'), { ...member, updatedBy: 'ana@acme.com' }));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/q'), { ...member, updatedBy: 'otra@acme.com' }));
  // Si el cuestionario tiene link, el miembro conserva el token al guardar.
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'items/qPriv'), { visibility: 'client' });
  });
  await assertSucceeds(setDoc(doc(as('ana@acme.com'), 'answers/qPriv'), { ...member, updatedBy: 'ana@acme.com', shareToken: TOKEN }));
  await assertFails(setDoc(doc(as('ana@acme.com'), 'answers/qPriv'), { ...member, updatedBy: 'ana@acme.com', shareToken: 'otro' }));
  // Al desactivar el link se cierra todo.
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'shares/' + TOKEN), { active: false });
  });
  await assertFails(getDoc(doc(db, 'shares/' + TOKEN)));
  await assertFails(getDoc(doc(db, 'items/qPriv')));
  await assertFails(getDoc(doc(db, 'answers/qPriv')));
  await assertFails(setDoc(doc(db, 'answers/qPriv'), ok));
  // Y solo el admin crea links.
  await assertFails(setDoc(doc(as('ana@acme.com'), 'shares/nuevo'), { itemId: 'q', active: true }));
  await assertSucceeds(setDoc(doc(as(ADMIN), 'shares/nuevo'), { itemId: 'q', active: true }));
});

test('presupuesto por link: se abre sin cuenta y se responde una sola vez', async () => {
  const TOKEN = 'tok_presupuesto_abcdefghijklmnopqrst';
  const base = { clientId: 'acme', projectId: 'p1', kind: 'quote', visibility: 'private', status: 'sent', currency: 'USD', lines: [] };
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'items/bq'), { ...base, modules: [{ id: 'mvp', amount: 100, required: true }], shareToken: TOKEN });
    await setDoc(doc(db, 'shares/' + TOKEN), { itemId: 'bq', clientId: 'acme', projectId: 'p1', label: 'Angelo', active: true });
    await setDoc(doc(db, 'items/bqDraft'), { ...base, status: 'draft', shareToken: TOKEN });
  });
  const db = anon();
  const ok = {
    status: 'accepted', decidedBy: 'Angelo · link', decidedAt: serverTimestamp(),
    selection: ['mvp', 'ia1'], decidedTotal: 2025, decidedExpress: true, decisionNote: 'Vamos', decisionToken: TOKEN,
  };
  await assertSucceeds(getDoc(doc(db, 'items/bq')));
  // Sin el token, con otro token, con campos de más o tocando precios: no.
  const { decisionToken, ...noToken } = ok;
  await assertFails(updateDoc(doc(db, 'items/bq'), noToken));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, decisionToken: 'otro' }));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, modules: [] }));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, status: 'sent' }));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, selection: 'mvp' }));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, decidedBy: 'x'.repeat(161) }));
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, decidedExpress: 'si' }));
  // El link apunta a "bq": otro presupuesto con el mismo token guardado no se abre ni se responde.
  await assertFails(getDoc(doc(db, 'items/bqDraft')));
  await assertFails(updateDoc(doc(db, 'items/bqDraft'), ok));
  await assertSucceeds(updateDoc(doc(db, 'items/bq'), ok));
  // Ya respondió: no se puede cambiar, ni aunque el admin lo vuelva a "sent" sin limpiar el token.
  await assertFails(updateDoc(doc(db, 'items/bq'), { ...ok, status: 'rejected' }));
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'items/bq'), { status: 'sent' });
  });
  await assertFails(updateDoc(doc(db, 'items/bq'), { status: 'rejected', decidedBy: 'Otro', decidedAt: serverTimestamp() }));
  // El miembro con cuenta también puede elegir módulos, firmando con su correo y sin token.
  await assertSucceeds(updateDoc(doc(as('ana@acme.com'), 'items/quote'), {
    status: 'accepted', decidedBy: 'ana@acme.com', decidedAt: serverTimestamp(), selection: ['mvp'], decidedTotal: 100,
  }));
  // Al desactivar el link se cierra.
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'items/bq'), { status: 'sent', decisionToken: null });
    await updateDoc(doc(ctx.firestore(), 'shares/' + TOKEN), { active: false });
  });
  await assertFails(getDoc(doc(db, 'items/bq')));
});

test('leads: cualquiera crea uno válido; solo el admin los lee', async () => {
  const lead = {
    name: 'Laura', email: 'laura@x.com', company: 'X', answers: { type: 'saas' },
    details: 'Hola', lang: 'es', createdAt: serverTimestamp(), status: 'new',
  };
  await assertSucceeds(setDoc(doc(anon(), 'leads/l1'), lead));
  await assertSucceeds(setDoc(doc(anon(), 'leads/contact'), {
    name: 'Contacto', email: 'contacto@x.com', answers: {}, details: 'Consulta',
    lang: 'es', createdAt: serverTimestamp(), status: 'new',
  }));
  await assertFails(setDoc(doc(anon(), 'leads/l2'), { ...lead, status: 'won' }));
  await assertFails(setDoc(doc(anon(), 'leads/l3'), { ...lead, email: 'no-es-correo' }));
  await assertFails(setDoc(doc(anon(), 'leads/l4'), { ...lead, admin: true }));
  await assertFails(setDoc(doc(anon(), 'leads/l5'), { ...lead, name: 'x'.repeat(121) }));
  await assertFails(getDoc(doc(anon(), 'leads/l1')));
  await assertFails(getDoc(doc(as('ana@acme.com'), 'leads/l1')));
  await assertSucceeds(getDoc(doc(as(ADMIN), 'leads/l1')));
});

test('todo lo que no está declarado queda cerrado', async () => {
  await assertFails(setDoc(doc(as('ana@acme.com'), 'random/x'), { a: 1 }));
  await assertFails(getDoc(doc(as(ADMIN), 'random/x')));
});
