import type { Metadata } from 'next';
import { inter, display } from './fonts';
import './globals.css';
import { I18nProviderClient } from '@/components/i18n-provider-client';
import { cookies, headers } from 'next/headers';
import { ThemeProvider } from '@/components/theme-provider';
import { getServerTranslation, resolveLang } from '@/i18n';
import { defaultNS } from '@/i18n/config';

const SITE_URL = 'https://www.fersoliz.dev';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  title: 'Fer Soliz · Forward Deployed Engineer',
  description:
    'Diseño y desarrollo apps, plataformas y software a medida para negocios, empresas y emprendedores. De la idea al lanzamiento.',
  keywords: ['Fer Soliz', 'Forward Deployed Engineer', 'ingeniería de producto', 'integraciones', 'Next.js', 'Flutter', 'Buenos Aires'],
  openGraph: {
    title: 'Fer Soliz · Forward Deployed Engineer',
    description: 'Apps, plataformas y software a medida para negocios, empresas y emprendedores. De la idea al lanzamiento.',
    type: 'website',
    url: SITE_URL,
    siteName: 'Fer Soliz',
  },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [headersList, cookieStore] = await Promise.all([headers(), cookies()]);
  // El idioma sale de la cookie del interruptor (si la persona ya eligió) o del navegador.
  const lang = resolveLang(cookieStore.get('i18next')?.value, headersList.get('accept-language'));
  const { i18n } = await getServerTranslation(lang, defaultNS);

  return (
    <html lang={lang} className="!scroll-smooth" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`${inter.variable} ${display.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div id="theme-transition-overlay" className="fixed inset-0 z-[100] pointer-events-none"></div>
          <I18nProviderClient lang={lang} resources={i18n.store.data}>
              {children}
          </I18nProviderClient>
        </ThemeProvider>
      </body>
    </html>
  );
}
