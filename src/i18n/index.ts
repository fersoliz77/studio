import { createInstance } from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { defaultNS, fallbackLng, getOptions, languages } from './config';

export type Lang = (typeof languages)[number];

// Elige 'en' o 'es': primero la cookie del interruptor de idioma, después el navegador.
export function resolveLang(cookieLang?: string | null, acceptLanguage?: string | null): Lang {
  const pick = (v?: string | null) => {
    const base = v?.trim().toLowerCase().split('-')[0];
    return languages.find((l) => l === base);
  };
  if (pick(cookieLang)) return pick(cookieLang)!;
  for (const part of (acceptLanguage ?? '').split(',')) {
    const found = pick(part.split(';')[0]);
    if (found) return found;
  }
  return fallbackLng;
}

// Instancia de i18next para el servidor (una por request).
export async function getServerTranslation(lang: string, ns: string = defaultNS, keyPrefix?: string) {
  const i18n = createInstance();
  await i18n
    .use(resourcesToBackend((language: string, namespace: string) => import(`../../public/locales/${language}/${namespace}.json`)))
    .init(getOptions(lang, ns));
  return { t: i18n.getFixedT(lang, ns, keyPrefix), i18n };
}
