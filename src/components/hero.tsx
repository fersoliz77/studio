'use client';
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { FaWhatsapp } from 'react-icons/fa';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { products } from '@/content/products';
import { cn } from "@/lib/utils";
import { PhoneMockup } from "./phone-mockup";
import { CountUp } from "./fx";

interface Stat { value: string; label: string }

const ROTATE_MS = 5000;

/* Vitrina de productos: las capturas reales rotan solas; las pestañas permiten elegir. */
function ProductShowcase() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const product = products[active];

  const tabsRef = useRef<HTMLDivElement>(null);

  // Mantener visible la pestaña activa dentro de su barra (sin mover la página).
  useEffect(() => {
    const bar = tabsRef.current;
    const tab = bar?.children[active] as HTMLElement | undefined;
    if (!bar || !tab) return;
    const left = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
  }, [active, reduce]);

  const next = useCallback(() => setActive((i) => (i + 1) % products.length), []);

  useEffect(() => {
    if (reduce || paused) return;
    const id = setTimeout(next, ROTATE_MS);
    return () => clearTimeout(id);
  }, [active, paused, reduce, next]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Halo del color del producto activo */}
      <div
        aria-hidden
        className="absolute -inset-10 -z-10 rounded-[3rem] opacity-25 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: product.accent }}
      />

      <div className="overflow-hidden rounded-2xl border bg-card shadow-[0_40px_100px_-40px_rgba(0,0,0,0.5)]">
        {/* Pestañas: una por producto */}
        <div ref={tabsRef} role="tablist" aria-label={t('hero.showcaseHint')} className="relative flex gap-1 overflow-x-auto border-b bg-muted/60 px-2 pt-2 [scrollbar-width:none]">
          {products.map((p, i) => {
            const selected = i === active;
            return (
              <button
                key={p.id}
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(i)}
                className={cn(
                  "relative flex shrink-0 items-center gap-2 rounded-t-lg px-3 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-live",
                  selected ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.accent }} />
                {p.name}
                {/* Barra de avance de la rotación */}
                {selected && !reduce && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 overflow-hidden rounded-full bg-muted">
                    <span
                      key={`${active}-${paused}`}
                      className="block h-full origin-left"
                      style={{
                        backgroundColor: p.accent,
                        animation: paused ? 'none' : `showcase-progress ${ROTATE_MS}ms linear forwards`,
                        transform: paused ? 'scaleX(1)' : undefined,
                      }}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Captura real */}
        <a href={`#product-${product.id}`} className="group relative block aspect-[16/10] overflow-hidden bg-muted" aria-label={`${product.name}: ${t('hero.showcaseOpen')}`}>
          <AnimatePresence initial={false}>
            <motion.div
              key={product.id}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority={active === 0}
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover object-top"
              />
            </motion.div>
          </AnimatePresence>
        </a>

        {/* Pie: qué es y en qué estado está */}
        <div className={cn("flex items-center justify-between gap-4 border-t px-4 py-3 transition-[padding] duration-500", product.appScreens && "sm:pl-[calc(min(24%,170px)-1rem)] xl:pl-[calc(min(24%,170px)-2rem)]")}>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{t(`products.items.${product.id}.tagline`)}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="live-dot !h-1.5 !w-1.5" />
              {t(`products.items.${product.id}.status`)}
            </p>
          </div>
          <a
            href={`#product-${product.id}`}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:underline underline-offset-4"
          >
            {t('hero.showcaseOpen')}
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Si el producto tiene app Android, aparece el celular flotando */}
      <AnimatePresence mode="wait">
        {product.appScreens && (
          <motion.div
            key={product.id}
            className="absolute -bottom-14 -left-6 xl:-left-12 z-20 hidden w-[24%] max-w-[170px] sm:block"
            initial={reduce ? false : { opacity: 0, y: 50, rotate: -10 }}
            animate={{ opacity: 1, y: 0, rotate: -5 }}
            exit={{ opacity: 0, y: 30, rotate: -10 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <PhoneMockup screens={product.appScreens} framed={product.appFramed} alt={`${product.name} · app Android`} accent={product.accent} interval={1600} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Hero() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const stats = t('hero.stats', { returnObjects: true }) as Stat[];

  // Al bajar: el texto sube y se desvanece; la vitrina baja un poco más lento (profundidad).
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const showcaseY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const showcaseRotate = useTransform(scrollYProgress, [0, 1], [0, 4]);

  const fadeUp = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section ref={sectionRef} id="hero" className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-24">
      {/* Fondo: cuadrícula suave + luz verde arriba */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--foreground)/0.05)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.05)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
        <div className="absolute left-1/2 top-0 h-[32rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,hsl(var(--live)/0.14),transparent)]" />
      </div>

      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-14 lg:gap-12 xl:gap-16 items-center">
          <motion.div className="min-w-0" style={reduce ? undefined : { y: textY, opacity: textOpacity }}>
            <motion.p
              {...fadeUp(0)}
              className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur"
            >
              <span className="live-dot !h-1.5 !w-1.5" />
              {t('hero.eyebrow')}
            </motion.p>
            <motion.h1
              {...fadeUp(0.08)}
              className="mt-6 font-headline text-5xl sm:text-6xl xl:text-7xl font-bold tracking-tight leading-[0.95] text-balance"
            >
              {t('hero.titleStart')}{' '}
              <span className="relative whitespace-nowrap text-live">
                {t('hero.titleHighlight')}
                <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute left-0 -bottom-2 h-3 w-full text-live/40">
                  <motion.path
                    d="M2 9 C 50 2, 150 2, 198 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, delay: 0.6, ease: 'easeInOut' }}
                  />
                </svg>
              </span>{' '}
              {t('hero.titleEnd')}
            </motion.h1>
            <motion.p {...fadeUp(0.16)} className="mt-8 max-w-xl text-lg md:text-xl leading-relaxed text-muted-foreground">
              {t('hero.description')}
            </motion.p>
            <motion.p {...fadeUp(0.2)} className="mt-3 max-w-xl text-base text-foreground/80">
              {t('hero.secondary')}
            </motion.p>
            <motion.div {...fadeUp(0.26)} className="mt-9 flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <a href="#products">
                  {t('hero.ctaProducts')}
                  <ArrowDown className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base bg-card/70">
                <a href="https://wa.me/5491160390824" target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp className="mr-2 h-5 w-5" />
                  {t('hero.ctaContact')}
                </a>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div {...fadeUp(0.18)} className="min-w-0">
            <motion.div style={reduce ? undefined : { y: showcaseY, rotateX: showcaseRotate, transformPerspective: 1200 }}>
              <ProductShowcase />
            </motion.div>
          </motion.div>
        </div>

        {Array.isArray(stats) && (
          <motion.dl {...fadeUp(0.32)} className="relative z-10 mt-20 md:mt-28 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border bg-border">
            {stats.map((s) => (
              <div key={s.label} className="bg-card/80 px-3 py-4 sm:px-6 sm:py-5 backdrop-blur">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-headline text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight tabular-nums"><CountUp value={s.value} /></dd>
                <dd className="mt-1 text-xs sm:text-sm leading-snug text-muted-foreground">{s.label}</dd>
              </div>
            ))}
          </motion.dl>
        )}
      </div>
    </section>
  );
}
