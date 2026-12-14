'use client';
import { useTranslation } from 'react-i18next';

/*
 * Interruptor de idioma (mismo diseño que Vibe Studio): la Tierra con océano
 * azul y continentes verdes que giran despacio; al lado, el código del idioma
 * activo. Sin banderas, porque un idioma no es de un solo país.
 */
// Continentes estilizados de una vuelta (24 de ancho); se dibujan dos veces
// seguidas para que el giro sea continuo.
const LAND: [number, number, number, number][] = [[6, 8, 4, 3], [8, 13, 2.5, 4], [16, 6, 3.5, 2], [18, 12, 3, 4.5], [21, 19, 2, 1.5], [12, 20, 2.5, 1.2]];

export function LanguageToggle() {
  const { i18n, t } = useTranslation();
  // El idioma viene del servidor, así que es el mismo en el primer pintado.
  const isEn = !!i18n.language?.startsWith('en');
  const label = isEn ? t('header.switchToSpanish') : t('header.switchToEnglish');

  return (
    <button
      type="button"
      className={`pref-switch pref-switch--language is-${isEn ? 'en' : 'es'}`}
      onClick={() => i18n.changeLanguage(isEn ? 'es' : 'en')}
      title={label}
      aria-label={label}
    >
      <span className="pref-switch__code is-en" aria-hidden="true">EN</span>
      <span className="pref-switch__code is-es" aria-hidden="true">ES</span>
      <span className="pref-switch__knob" aria-hidden="true">
        <svg className="pref-planet" viewBox="0 0 48 24" focusable="false">
          {[0, 24].map((x) => LAND.map(([cx, cy, rx, ry]) => (
            <ellipse key={`${x}-${cx}-${cy}`} cx={cx + x} cy={cy} rx={rx} ry={ry} />
          )))}
        </svg>
      </span>
    </button>
  );
}
