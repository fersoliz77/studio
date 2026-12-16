# Plantilla de avisos en EmailJS

El servicio Gmail es `service_gmp5tx2` y la plantilla usada por contacto,
cotizaciones y portal es `template_gjpugf9`. La plantilla vive en el dashboard
de EmailJS y **no se despliega automáticamente desde este repo**.

1. En **Email Templates → Contact Us → Content**, cambiar **Subject** a
   `Fer Soliz · {{title}}`.
2. Entrar a **Edit Content** y reemplazar el HTML por el contenido de
   [`emailjs-template.html`](emailjs-template.html). Conservar dobles llaves
   (`{{message}}`), no triples; el contenido aportado por visitantes debe
   escaparse como texto.
3. En el panel derecho, conservar **To Email** como el buzón del dueño.
   Cambiar **From Name** a `Fer Soliz · Portfolio` y **Reply To** a
   `{{from_email}}` (antes estaba `{{email}}`, que no se enviaba).
   Dejar marcada **Use Default Email Address**.
4. Guardar y usar **Test It**. Después enviar un contacto real desde el sitio
   y verificar asunto, destinatario, contenido y botón; el envío de prueba
   del editor puede no tener todas las variables de producción.

Variables que envía `src/lib/portal/notify.ts`: `title`, `from_name`,
`from_email`, `contact_email` (texto legible aun cuando no hay dirección) y
`message`, además de los alias `name` y `email` para compatibilidad con la
plantilla anterior. En links anónimos de cuestionario puede no existir
`from_email`; el link al panel sigue funcionando.

**Destinatario:** `To Email` está fijo en el buzón de Fer. Son avisos internos
para quien administra el portfolio, no correos destinados al visitante o al
cliente. Si la pestaña **Auto-Reply** estuviera activada, es un envío separado:
revisarla antes de asumir que ningún cliente recibe correo.

Los leads se guardan antes del aviso. EmailJS es un canal secundario: si
caduca su OAuth o se agota la cuota, revisar `/admin` → **Pedidos**.
