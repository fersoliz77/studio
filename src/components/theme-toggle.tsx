'use client';
import { useEffect, useState } from 'react';
import { useTheme } from "next-themes";
import { useTranslation } from 'react-i18next';
import { useThemeToggle } from './theme-provider';

/*
 * Interruptor de tema (mismo diseño que Vibe Studio): cielo de día con sol y
 * nubes; de noche, luna y estrellas. Estilos en globals.css (.pref-switch).
 */
export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme } = useTheme();
  const { toggleThemeWithEvent } = useThemeToggle();
  const { t } = useTranslation();

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={t('header.darkMode')}
      title={t('header.darkMode')}
      className={`pref-switch pref-switch--theme${isDark ? ' is-on' : ''}`}
      onClick={toggleThemeWithEvent}
      disabled={!mounted}
    >
      <span className="pref-switch__scene" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <span className="pref-switch__knob" aria-hidden="true" />
    </button>
  );
}
