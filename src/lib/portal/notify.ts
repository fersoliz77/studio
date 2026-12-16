'use client';

import emailjs from '@emailjs/browser';

// Aviso a Fer por correo (mismo servicio y plantilla que el formulario de contacto).
// Si falla no bloquea nada: el dato ya quedó guardado en Firestore.
export async function notifyFer(subject: string, fromName: string, fromEmail: string, body: string) {
  if (process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === '1') {
    console.info('[notifyFer en modo emulador, no se envía]', subject);
    return;
  }
  try {
    await emailjs.send(
      'service_gmp5tx2',
      'template_gjpugf9',
      {
        title: subject,
        name: fromName,
        email: fromEmail,
        from_name: fromName,
        from_email: fromEmail,
        contact_email: fromEmail || 'No disponible (enlace privado)',
        message: body,
      },
      { publicKey: 'UN9L4rz3vc2mZfQaX' },
    );
  } catch (e) {
    console.error('notifyFer', e);
  }
}
