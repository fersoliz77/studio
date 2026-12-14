'use client';

import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import dynamic from 'next/dynamic';
import { useTranslation } from "react-i18next";

// Debajo del primer pantallazo: se cargan aparte
const Products = dynamic(() => import("@/components/products").then(mod => mod.Products), { ssr: false });
const HowIBuild = dynamic(() => import("@/components/how-i-build").then(mod => mod.HowIBuild), { ssr: false });
const Contact = dynamic(() => import("@/components/contact").then(mod => mod.Contact), { ssr: false });

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 relative overflow-x-hidden">
        <Hero />
        <Products />
        <HowIBuild />
        <Contact />
      </main>
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Fer Soliz</p>
          <p>{t('footer.built')}</p>
        </div>
      </footer>
    </div>
  );
}
