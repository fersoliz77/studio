'use client';
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { RevealWords, Spotlight } from "./fx";
import { products } from "@/content/products";
import { SkillsTabs } from "./skills-tabs";

interface Capability { title: string; text: string; proof: string[] }
interface Step { title: string; text: string }

const productByName = Object.fromEntries(products.map((p) => [p.name, p]));

export function HowIBuild() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const capabilities = t('how.capabilities', { returnObjects: true }) as Capability[];
  const process = t('how.process', { returnObjects: true }) as Step[];
  const processRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress: processProgress } = useScroll({ target: processRef, offset: ['start 85%', 'start 35%'] });
  const lineScale = useTransform(processProgress, [0, 1], [0, 1]);

  const reveal = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section id="how" className="scroll-mt-20 py-20 md:py-28 border-t bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div {...reveal()} className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('how.eyebrow')}</p>
          <h2 className="mt-3 font-headline text-4xl md:text-6xl font-bold tracking-tight text-balance">
            <RevealWords text={t('how.title')} />
          </h2>
          <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{t('how.description')}</p>
        </motion.div>

        {/* Problemas resueltos, cada uno con el producto que lo prueba */}
        <h3 className="mt-16 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t('how.capabilitiesTitle')}</h3>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.isArray(capabilities) && capabilities.map((c, i) => (
            <motion.div key={c.title} {...reveal((i % 4) * 0.07)} whileHover={reduce ? undefined : { y: -4 }}>
            <Spotlight className="flex h-full flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-foreground/25">
              <p className="font-headline text-lg font-semibold leading-snug">{c.title}</p>
              <p className="mt-2 flex-1 text-sm text-muted-foreground leading-relaxed">{c.text}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {c.proof.map((name) => {
                  const p = productByName[name];
                  return (
                    <a
                      key={name}
                      href={p ? `#product-${p.id}` : '#products'}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p?.accent }} />
                      {name}
                    </a>
                  );
                })}
              </div>
            </Spotlight>
            </motion.div>
          ))}
        </div>

        {/* El proceso: 4 pasos en fila, con una línea que se dibuja al bajar */}
        <div className="mt-20">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t('how.processTitle')}</h3>
          <ol ref={processRef} className="relative mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <span aria-hidden className="absolute left-5 right-5 top-5 hidden h-px bg-border lg:block" />
            <motion.span
              aria-hidden
              className="absolute left-5 right-5 top-[19px] hidden h-0.5 origin-left rounded-full bg-live lg:block"
              style={{ scaleX: reduce ? 1 : lineScale }}
            />
            {Array.isArray(process) && process.map((s, i) => (
              <motion.li key={s.title} {...reveal(i * 0.1)} className="relative">
                <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full border bg-background font-mono text-sm shadow-sm">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="mt-4 font-headline text-lg font-semibold">{s.title}</p>
                <p className="mt-1.5 text-muted-foreground leading-relaxed">{s.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* Habilidades y herramientas, por categoría */}
        <div className="mt-24">
          <div className="max-w-2xl">
            <h3 className="font-headline text-3xl md:text-4xl font-bold tracking-tight">
              <RevealWords text={t('how.toolsTitle')} />
            </h3>
            <p className="mt-3 text-muted-foreground leading-relaxed">{t('how.toolsDescription')}</p>
          </div>
          <div className="mt-8">
            <SkillsTabs />
          </div>
        </div>
      </div>
    </section>
  );
}
