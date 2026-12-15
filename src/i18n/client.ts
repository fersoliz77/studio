import i18next, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';
import { getOptions, languages } from './config';

const runsOnBrowser = typeof window !== 'undefined';

// En el navegador se reutiliza una sola instancia. En el servidor se crea una por render,
// para que dos visitas con idiomas distintos no compartan el mismo estado.
let browserInstance: I18n | null = null;

function createClient(lang: string, resources: Record<string, any>) {
  const instance = i18next.createInstance();
  instance
    .use(initReactI18next)
    .use(LanguageDetector)
    .use(Backend)
    .init({
      ...getOptions(lang),
      lng: lang,
      resources,
      backend: { loadPath: '/locales/{{lng}}/{{ns}}.json' },
      detection: {
        order: ['htmlTag', 'cookie', 'path', 'navigator'],
        caches: ['cookie'],
        lookupCookie: 'i18next',
        lookupFromPathIndex: 0,
      },
      preload: runsOnBrowser ? languages : [],
    });
  return instance;
}

export function getI18nClient(lang: string, resources: Record<string, any>) {
  if (!runsOnBrowser) return createClient(lang, resources);
  if (!browserInstance) browserInstance = createClient(lang, resources);
  else if (browserInstance.language !== lang) browserInstance.changeLanguage(lang);
  return browserInstance;
}
