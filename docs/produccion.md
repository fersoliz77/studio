# Verificación de producción — 16 de diciembre de 2026

Sitio: `https://www.fersoliz.dev`. Proyecto Firebase:
`portfolio-pro-7y54a`. Este registro distingue pruebas realizadas de
suposiciones; no contiene credenciales ni datos privados.

## Resultados comprobados

| Área | Resultado | Alcance |
| --- | --- | --- |
| DNS / HTTPS | OK | `fersoliz.dev` redirige (308) a `www`, con HTTPS válido; las páginas públicas responden 200. |
| SEO | OK | Canonical, Open Graph, imagen, sitemap y robots publicados apuntan a `www.fersoliz.dev`. |
| Firebase Auth | OK, configuración | Se leyó la configuración por API administrativa y se añadieron ambos dominios a `authorizedDomains` sin quitar los anteriores. El popup de Google abre la pantalla de Google desde `/portal`. No se completó un inicio de sesión con cuenta real. |
| Chat | OK | Se envió una pregunta real sobre Vibe Studio y respondió con información del portfolio. |
| Cotización | Parcial | Se envió una cotización de prueba desde la web; se confirmó el documento en Firestore vía API y después se eliminó el registro de prueba. **El aviso por correo falló**. |
| Contacto | Fallo | EmailJS devolvió HTTP 412, `Gmail_API: Invalid grant. Please reconnect your Gmail account`; el mensaje de prueba no se entregó. |
| Firestore | OK, emulador | `npm run test:rules`: 10/10 pruebas, incluidos accesos anónimos, de cliente y de admin. Esto no sustituye un test con cuentas reales en producción. |
| Build | OK | `npm run typecheck` y `npm run build` con Next.js 15.5.31. |
| Secretos | Sin credenciales privadas detectadas | Revisión de archivos versionados y de nombres de archivos en el historial; `.env.local` y reglas generadas están ignorados. La Firebase web API key y EmailJS public key son públicas por diseño. No es una auditoría exhaustiva de todo el historial de Git. |

## Acciones pendientes / riesgos

### Cambio posterior: bandeja duradera de contactos

El formulario de contacto ya no depende de EmailJS: guarda un lead validado
por reglas de Firestore y solo muestra éxito cuando la escritura termina.
`/admin` → **Pedidos** distingue contacto de cotización; ambos quedan
visibles con estado `Nuevo`. Cotizaciones ya usaban esa misma persistencia.
Es imprescindible revisar esta bandeja regularmente: **no hay aviso automático
por correo para contactos ni cotizaciones**. Los avisos EmailJS de presupuestos
y cuestionarios del portal aún dependen del servicio Gmail; la falla del 412
afecta esos avisos también, aunque el dato se guarda en Firestore.
**Comprobación de la nueva versión:** Vercel informó despliegue exitoso del
commit `575cae4`. En `https://www.fersoliz.dev/#contact` se envió un mensaje
de prueba, el formulario se vació tras confirmar la escritura y la consulta
administrativa a Firestore encontró exactamente un lead `new` con `answers`
vacío. Se eliminó ese registro de prueba después de verificarlo. La tabla
de arriba describe la versión anterior a este cambio.

1. **EmailJS — pendiente para avisos del portal, no para guardar contactos.**
   En el dashboard de EmailJS, abrir el servicio Gmail `service_gmp5tx2`,
   reconectar la cuenta Gmail (revocar y volver a autorizar si hace falta)
   y enviar un email de prueba. Después probar el aviso de presupuesto y de
   cuestionario del portal. El `template_gjpugf9` y el servicio deben seguir
   activos. No se puede reparar una concesión OAuth caducada solo desde el repo.
   Hasta entonces revisar `/admin` manualmente; los mensajes y las cotizaciones
   allí se guardan sin usar EmailJS.
2. **Dependencias:** `npm audit --omit=dev` aún reporta 15 hallazgos
   (0 críticos, 8 altos, 6 moderados, 1 bajo) después de `npm audit fix`.
   Se aplicaron las actualizaciones compatibles, incluida Next.js 15.5.31.
   Los restantes requieren migraciones mayores de Firebase, i18next, Zod y
   Next.js o actualizaciones de la cadena del AI SDK. No usar `npm audit fix
   --force` sin migración y pruebas de regresión: puede romper la aplicación.
   Volver a ejecutar el audit antes del próximo despliegue; no afirmar
   que las dependencias estén libres de vulnerabilidades.
3. **Autenticación E2E:** probar con una cuenta cliente invitada y verificada y
   otra no invitada; confirmar que solo la primera accede al proyecto que le
   corresponde. Las reglas del emulador pasan, pero no se usaron credenciales
   de clientes reales ni se crearon proyectos ficticios en producción.
4. **Search Console:** verificar la propiedad de dominio `fersoliz.dev` y
   enviar `https://www.fersoliz.dev/sitemap.xml` si todavía no se hizo.
   Esto requiere acceso al perfil dueño de la propiedad; no se pudo confirmar
   desde el CLI disponible.
5. **Chat y abuso:** se añadieron límites de tamaño e historial en la Server
   Action. No sustituyen un rate limit por IP/identidad del lado servidor; en
   particular un endpoint público puede consumir cuota de Gemini.

## Comandos de comprobación

```bash
npm run typecheck
npm run build
npm run test:rules
npm audit --omit=dev
git status --short
```

Para cotejar las reglas desplegadas con `firestore.rules.template`, generar
localmente con `ADMIN_EMAILS` y revisar diferencias antes de ejecutar
`npm run deploy:rules`. **No desplegar reglas automáticamente por una mera
prueba de dominio.**
