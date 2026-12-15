import { ImageResponse } from 'next/og';

// Imagen que muestran WhatsApp, LinkedIn y X al compartir el link.
export const alt = 'Fer Soliz · Construyo productos reales con IA';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: '#0b0d12',
          backgroundImage: 'radial-gradient(circle at 85% 15%, rgba(59,130,246,0.35), transparent 45%)',
          color: '#f2f5fa',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: '#f2f5fa',
              color: '#0b0d12',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            FS
          </div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>Fer Soliz</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 84, fontWeight: 700, letterSpacing: -2, lineHeight: 1.04 }}>
            <div style={{ display: 'flex' }}>Construyo productos</div>
            <div style={{ display: 'flex' }}>
              <span style={{ color: '#60a5fa', marginRight: 22 }}>reales</span>
              <span>con IA.</span>
            </div>
          </div>
          <div style={{ fontSize: 27, color: '#a3adbd' }}>
            Delivery, software para restaurantes, educación, una app de barrio y una radio.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, color: '#34c88a' }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: '#34c88a' }} />
          5 productos publicados y en uso
        </div>
      </div>
    ),
    size,
  );
}
