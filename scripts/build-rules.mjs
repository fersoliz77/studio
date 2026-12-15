// Genera firestore.rules desde firestore.rules.template con los correos de admin.
// Los correos salen de ADMIN_EMAILS en .env.local (separados por coma) y nunca se suben al repo.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

function readEnv(file) {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
      }),
  );
}

const raw = process.env.ADMIN_EMAILS || readEnv('.env.local').ADMIN_EMAILS || '';
const emails = raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
if (!emails.length || emails.some((e) => !/^[^@\s'"]+@[^@\s'"]+\.[^@\s'"]+$/.test(e))) {
  console.error('Falta ADMIN_EMAILS en .env.local (ejemplo: ADMIN_EMAILS=tu@correo.com)');
  process.exit(1);
}

const template = readFileSync('firestore.rules.template', 'utf8');
const list = `[${emails.map((e) => `'${e}'`).join(', ')}]`;
writeFileSync('firestore.rules', template.replace('__ADMIN_EMAILS__', list));
console.log(`firestore.rules generado con ${emails.length} admin(s).`);
