# www.fersoliz.dev

Portfolio personal de Fer Soliz: productos publicados construidos con IA.

- Next.js 15 (App Router), React 18, Tailwind, shadcn/ui, framer-motion.
- Idiomas: inglés y español con i18next. El idioma sale de la cookie `i18next` (interruptor) o del navegador.
- Asistente en `/chat` con el AI SDK (Google).
- Contacto con EmailJS, con campo trampa, tiempo mínimo y un envío por minuto.
- Desplegado en Vercel.

```bash
npm install
npm run dev        # http://localhost:9002
npm run typecheck
npm run build
npm run test:rules
npm audit --omit=dev
```

## Producción y seguridad

- Dominio principal: `https://www.fersoliz.dev` (el dominio sin `www` redirige).
- Vercel despliega los commits de `main`. Firebase Authentication debe autorizar
  `fersoliz.dev` y `www.fersoliz.dev`.
- Configuración local: `.env.local` (ignorada). `ADMIN_EMAILS` genera
  `firestore.rules` mediante `npm run rules:build`; **nunca** subir el archivo
  generado ni tokens, claves privadas o credenciales de servicio.
- La configuración web de Firebase en `src/lib/firebase.ts` y la public key de
  EmailJS son públicas por diseño. La seguridad de datos depende de las reglas
  desplegadas de Firestore, no de ocultar esa API key.
- El asistente usa una clave de Google solo en el servidor. Las Server Actions
  son públicas: revisar sus límites y consumo al cambiar el chat.

Ver [verificación de producción](docs/produccion.md) para resultados reales,
riesgos pendientes y pasos de recuperación.
