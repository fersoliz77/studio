'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import { Button } from './ui/button';

// Invitación a "Cotiza tu plataforma", entre "Cómo construyo" y "Contacto".
export function QuoteCta() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const points = t('cta.points', { returnObjects: true }) as string[];

  return (
    <section id="quote" className="scroll-mt-20 py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[2rem] border bg-card p-8 md:p-14"
        >
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-live/10 blur-3xl" />
          <div className="relative grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('cta.eyebrow')}</p>
              <h2 className="mt-3 font-headline text-3xl font-bold tracking-tight text-balance md:text-5xl">{t('cta.title')}</h2>
              <p className="mt-4 max-w-xl text-lg text-muted-foreground leading-relaxed">{t('cta.description')}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {Array.isArray(points) && points.map((p) => (
                  <li key={p} className="inline-flex items-center gap-1.5 rounded-full border bg-background/60 px-3 py-1 text-sm">
                    <Check className="h-3.5 w-3.5 text-live" />{p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <Button asChild size="lg" className="h-14 w-full gap-2 text-base md:w-auto md:px-8">
                <Link href="/cotiza">{t('cta.button')}<ArrowRight className="h-5 w-5" /></Link>
              </Button>
              <Link href="/portal" className="inline-flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <LockKeyhole className="h-3.5 w-3.5" />{t('cta.portal')}
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
