'use client';
import Image from "next/image";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Globe, Monitor } from "lucide-react";
import { FaAndroid, FaGooglePlay } from "react-icons/fa";
import { Button } from "./ui/button";
import { products, type Platform, type Product } from "@/content/products";
import { cn } from "@/lib/utils";
import { PhoneMockup } from "./phone-mockup";
import { Parallax, RevealWords, TiltIn } from "./fx";

const platformIcon: Record<Platform, React.ComponentType<{ className?: string }>> = {
  web: Globe,
  android: FaAndroid,
  windows: Monitor,
};

function BrowserFrame({ product }: { product: Product }) {
  return (
    <a
      href={product.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-2xl border bg-card shadow-[0_30px_80px_-40px_rgba(0,0,0,0.45)] overflow-hidden transition-transform duration-500 hover:-translate-y-1"
      aria-label={`${product.name} · ${product.domain}`}
    >
      <div className="flex items-center gap-3 border-b bg-muted/50 px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        </div>
        <div className="flex flex-1 items-center justify-center gap-2 rounded-md bg-background/80 px-3 py-1 text-xs font-mono text-muted-foreground">
          <span className="live-dot !h-1.5 !w-1.5" />
          {product.domain}
        </div>
        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
        />
      </div>
    </a>
  );
}

function ProductRow({ product, index }: { product: Product; index: number }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const k = `products.items.${product.id}`;
  const built = t(`${k}.built`, { returnObjects: true }) as string[];
  const flip = index % 2 === 1;

  return (
    <motion.article
      id={`product-${product.id}`}
      initial={reduce ? false : { opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="scroll-mt-28 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center"
    >
      <div className={cn("relative", flip && "lg:order-last", product.appScreens && "pb-10 sm:pb-0")}>
        {/* Luz del color del producto, detrás, a otra velocidad */}
        <Parallax speed={50} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-[10%] rounded-full opacity-30 blur-3xl" style={{ backgroundColor: product.accent }} />
        </Parallax>
        <TiltIn>
          <BrowserFrame product={product} />
        </TiltIn>
        {product.appScreens && (
          <Parallax
            speed={70}
            className={cn(
              "absolute -bottom-6 sm:-bottom-12 z-10 w-[30%] min-w-[104px] max-w-[190px]",
              flip ? "left-2 lg:-left-8" : "right-2 lg:-right-8"
            )}
          >
            <PhoneMockup screens={product.appScreens} framed={product.appFramed} alt={`${product.name} · app Android`} accent={product.accent} />
          </Parallax>
        )}
      </div>

      <div className="relative">
        {/* Número gigante de fondo */}
        <Parallax speed={40} className="pointer-events-none absolute -top-16 right-0 -z-10 select-none">
          <span aria-hidden className="font-headline text-[9rem] md:text-[12rem] font-bold leading-none text-transparent [-webkit-text-stroke:1.5px_hsl(var(--foreground)/0.08)]">
            {String(index + 1).padStart(2, '0')}
          </span>
        </Parallax>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="font-mono text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
          <span className="text-muted-foreground">{t(`${k}.category`)}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-live/30 bg-live/10 px-2.5 py-0.5 text-xs font-medium text-live">
            <span className="live-dot !h-1.5 !w-1.5" />
            {t(`${k}.status`)}
          </span>
        </div>

        <h3 className="mt-4 font-headline text-3xl md:text-5xl font-bold tracking-tight">
          <RevealWords text={product.name} />
        </h3>
        <p className="mt-3 text-lg md:text-xl leading-snug text-foreground/90">{t(`${k}.tagline`)}</p>

        <div className="mt-6 rounded-xl border-l-2 pl-4" style={{ borderColor: product.accent }}>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('products.problemLabel')}</p>
          <p className="mt-1 text-muted-foreground leading-relaxed">{t(`${k}.problem`)}</p>
        </div>

        {Array.isArray(built) && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('products.builtLabel')}</p>
            <ul className="mt-3 space-y-2.5">
              {built.map((item, n) => (
                <motion.li
                  key={item}
                  className="flex gap-3 leading-relaxed"
                  initial={reduce ? false : { opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.8 }}
                  transition={{ duration: 0.5, delay: n * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Check className="mt-1 h-4 w-4 shrink-0 text-live" />
                  <span>{item}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {product.platforms.map((p) => {
            const Icon = platformIcon[p];
            return (
              <span key={p} className="inline-flex items-center gap-1.5 rounded-md bg-foreground text-background px-2.5 py-1 text-xs font-medium">
                <Icon className="h-3.5 w-3.5" />
                {t(`products.platforms.${p}`)}
              </span>
            );
          })}
          {product.stack.map((s) => (
            <span key={s} className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground">
              {s}
            </span>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button asChild>
            <a href={product.url} target="_blank" rel="noopener noreferrer">
              {t('products.visit')}
              <ArrowUpRight className="ml-1.5 h-4 w-4" />
            </a>
          </Button>
          {product.playStoreUrl && (
            <Button asChild variant="outline">
              <a href={product.playStoreUrl} target="_blank" rel="noopener noreferrer">
                <FaGooglePlay className="mr-2 h-4 w-4" />
                {t('products.playStore')}
              </a>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">{t(`${k}.metric`)}</span>
        </div>
      </div>
    </motion.article>
  );
}

export function Products() {
  const { t } = useTranslation();

  return (
    <section id="products" className="scroll-mt-20 py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('products.eyebrow')}</p>
          <h2 className="mt-3 font-headline text-4xl md:text-6xl font-bold tracking-tight text-balance">
            <RevealWords text={t('products.title')} />
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{t('products.description')}</p>
        </div>
        <div className="mt-16 md:mt-24 space-y-28 md:space-y-44">
          {products.map((p, i) => (
            <ProductRow key={p.id} product={p} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
