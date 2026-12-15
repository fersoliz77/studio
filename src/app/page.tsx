'use client';

import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useTranslation } from "react-i18next";

// Debajo del primer pantallazo: su JavaScript se carga aparte, pero el HTML sale del servidor
// para que buscadores y vistas previas vean todo el contenido.
const Products = dynamic(() => import("@/components/products").then(mod => mod.Products));
const HowIBuild = dynamic(() => import("@/components/how-i-build").then(mod => mod.HowIBuild));
const QuoteCta = dynamic(() => import("@/components/quote-cta").then(mod => mod.QuoteCta));
const Contact = dynamic(() => import("@/components/contact").then(mod => mod.Contact));

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 relative overflow-x-hidden">
        <Hero />
        <Products />
        <HowIBuild />
        <QuoteCta />
        <Contact />
      </main>
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Fer Soliz</p>
          <div className="flex items-center gap-4">
            <Link href="/portal" className="hover:text-foreground transition-colors">{t('footer.clientAccess')}</Link>
            <p>{t('footer.built')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
