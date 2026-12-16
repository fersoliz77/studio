import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Fer Soliz · Forward Deployed Engineer · Entiendo tu negocio. Construyo tu producto.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpengraphImage() {
  const [devicesBuffer, logoBuffer, displayFont, bodyFont] = await Promise.all(
    ['og/devices.png', 'branding/logo-preview.png', 'og/bricolage-bold.ttf', 'og/inter-regular.ttf'].map((file) =>
      readFile(path.join(process.cwd(), 'public', file)),
    ),
  );
  const devices = `data:image/png;base64,${devicesBuffer.toString('base64')}`;
  const logo = `data:image/png;base64,${logoBuffer.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          background: '#031320',
          backgroundImage: 'radial-gradient(circle at 80% 33%, #075b78 0%, #092c42 33%, #031320 70%)',
          color: '#f7fcff',
          fontFamily: 'Inter',
        }}
      >
        {/* The angled montage is generated from published Fly Delivery screenshots. */}
        <div style={{ display: 'flex', position: 'absolute', top: 184, right: -60, width: 830, height: 280, transform: 'rotate(-17deg)', background: 'linear-gradient(180deg, transparent, #00d9ea 48%, transparent)', opacity: 0.19 }} />
        <img src={devices} alt="" width={700} height={454} style={{ position: 'absolute', top: 72, right: 10, width: 700, height: 454, objectFit: 'contain' }} />

        <div style={{ display: 'flex', position: 'absolute', top: 46, left: 65, alignItems: 'center', gap: 10 }}>
          <img src={logo} alt="" width={48} height={48} style={{ width: 48, height: 48, objectFit: 'contain' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700 }}>Fer Soliz</div>
            <div style={{ display: 'flex', fontSize: 15, color: '#b5d1d6' }}>Forward Deployed Engineer &amp; AI Product Builder</div>
          </div>
        </div>

        <div style={{ display: 'flex', position: 'absolute', top: 168, left: 65, width: 595, flexDirection: 'column', fontFamily: 'Bricolage', fontSize: 54, fontWeight: 800, letterSpacing: -2, lineHeight: 1.14 }}>
          <div style={{ display: 'flex' }}>Entiendo tu negocio.</div>
          <div style={{ display: 'flex', color: '#53e5d5' }}>Construyo tu producto.</div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', top: 337, left: 66, width: 505, borderLeft: '3px solid #50e4d7', paddingLeft: 18, color: '#c4d9dd', fontSize: 21, lineHeight: 1.35 }}>
          Diseño y desarrollo apps, plataformas y software a medida para negocios, empresas y emprendedores. De la idea al lanzamiento, con foco en utilidad, diseño e impacto.
        </div>

        <div style={{ display: 'flex', position: 'absolute', bottom: 35, left: 65, width: 1070, alignItems: 'center', gap: 0, borderTop: '1px solid #2b6b82', paddingTop: 18, fontSize: 16, color: '#d7eced' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingRight: 26, borderRight: '1px solid #326077' }}>
            <div style={{ display: 'flex', width: 23, height: 23, border: '2px solid #5de5ee', borderRadius: 5, transform: 'rotate(-8deg)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 15, lineHeight: 1.25 }}><span>Apps &amp;</span><span>plataformas</span></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 26px', borderRight: '1px solid #326077' }}>
            <div style={{ display: 'flex', width: 23, height: 23, border: '2px solid #5de5ee', borderRadius: 13 }} />
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 15, lineHeight: 1.25 }}><span>Integraciones &amp;</span><span>automatización</span></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingLeft: 26 }}>
            <div style={{ display: 'flex', width: 23, height: 23, border: '2px solid #5de5ee', transform: 'rotate(45deg)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 15, lineHeight: 1.25 }}><span>Ingeniería de</span><span>producto</span></div>
          </div>
          <div style={{ display: 'flex', marginLeft: 'auto', padding: '11px 22px', borderRadius: 30, background: '#46e5ee', color: '#06222f', fontSize: 17, fontWeight: 700 }}>fersoliz.dev</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Inter', data: bodyFont, weight: 400, style: 'normal' },
        { name: 'Bricolage', data: displayFont, weight: 800, style: 'normal' },
      ],
    },
  );
}
