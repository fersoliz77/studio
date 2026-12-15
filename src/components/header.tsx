'use client';
import Link from "next/link";
import Image from "next/image";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useState, useEffect } from "react";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { useTranslation } from 'react-i18next';
import { FaBars } from 'react-icons/fa';
import { Sparkles } from 'lucide-react';

const navItems = [
  { id: "products", label: "header.products" },
  { id: "how", label: "header.how" },
  { id: "contact", label: "header.contact" },
];

export function Header() {
  const { t } = useTranslation();
  const pathname = usePathname();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 800);

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const documentHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = (scrollY / documentHeight) * 100;
      setScrollProgress(progress);
      setIsScrolled(scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const closeMobileMenu = () => setIsMobileMenuMenuOpen(false);

  const getLinkHref = (id: string) => {
    return pathname === '/' ? `#${id}` : `/#${id}`;
  };

  return (
    <header className={cn(
      "fixed w-full z-50 transition-all duration-500 ease-out",
      isMounted ? "top-0" : "-top-20",
      isScrolled ? "bg-background/75 backdrop-blur-md border-b" : "bg-transparent"
    )}>
      <div className="container mx-auto flex h-16 md:h-20 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-3 text-xl font-bold font-headline tracking-tight">
            <span className="relative">
              <Image
                src="/profile.png"
                alt=""
                width={36}
                height={36}
                priority
                className="h-9 w-9 rounded-full object-cover ring-2 ring-background shadow-sm"
              />
              <span aria-hidden className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-live" />
            </span>
            {t('header.name')}
          </Link>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
          {navItems.map(item => (
            <Link key={item.id} href={getLinkHref(item.id)} className="hover:text-primary transition-colors duration-300 relative after:content-[''] after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-0 after:bg-primary after:transition-all after:duration-300 hover:after:w-full">
              {t(item.label)}
            </Link>
          ))}
          <Link href="/cotiza" className="rounded-full bg-live/10 px-3 py-1 font-semibold text-live transition-colors hover:bg-live/15">
            {t('header.quote')}
          </Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <Button asChild variant="outline" size="sm" className="hidden sm:flex">
            <Link href="/chat">
              <Sparkles className="mr-2 h-4 w-4" />
              {t('header.aiAssistant')}
            </Link>
          </Button>
          <ThemeToggle />
          <LanguageToggle />
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuMenuOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="outline" size="icon">
                <FaBars className="h-6 w-6" />
                <span className="sr-only">Open navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <div className="flex flex-col gap-6 p-6 pt-12">
                {navItems.map(item => (
                  <Link key={item.id} href={getLinkHref(item.id)} className="text-2xl font-medium hover:text-primary transition-colors" onClick={closeMobileMenu}>
                    {t(item.label)}
                  </Link>
                ))}
                <Link href="/cotiza" className="text-2xl font-medium text-live" onClick={closeMobileMenu}>
                  {t('header.quote')}
                </Link>
                <Button asChild className="mt-4">
                  <Link href="/chat" onClick={closeMobileMenu}>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {t('header.aiAssistant')}
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <div
        className="absolute bottom-0 left-0 h-0.5 bg-live transition-all duration-100 ease-out"
        style={{ width: `${scrollProgress}%` }}
      />
    </header>
  );
}
