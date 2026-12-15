'use client';

// Muestra un documento HTML aislado: sin allow-same-origin, sus scripts corren en un origen
// opaco y no pueden leer la sesión ni la página del portal.
export function DocFrame({ html, title }: { html: string; title: string }) {
  return (
    <iframe
      title={title}
      srcDoc={html}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-forms"
      referrerPolicy="no-referrer"
      className="h-full w-full flex-1 border-0 bg-white"
    />
  );
}
