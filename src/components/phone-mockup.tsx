'use client';
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface PhoneMockupProps {
  screens: string[];
  /** true si las imágenes ya traen el dibujo del celular. */
  framed?: boolean;
  alt: string;
  accent?: string;
  interval?: number;
  className?: string;
}

/*
 * Celular con pantallas reales de la app que van pasando solas.
 * Si la imagen ya trae el celular dibujado se muestra tal cual; si es la
 * pantalla sola, se le dibuja un marco oscuro con cámara perforada.
 */
export function PhoneMockup({ screens, framed, alt, accent, interval = 3200, className }: PhoneMockupProps) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce || screens.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % screens.length), interval);
    return () => clearInterval(id);
  }, [reduce, screens.length, interval]);

  const slides = (
    <AnimatePresence initial={false}>
      <motion.div
        key={screens[i]}
        className="absolute inset-0"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <Image
          src={screens[i]}
          alt={`${alt} · ${i + 1}/${screens.length}`}
          fill
          sizes="240px"
          className={framed ? "object-contain" : "object-cover object-top"}
        />
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div className={cn("relative", className)}>
      {framed ? (
        <div className="relative aspect-[480/1000] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]">{slides}</div>
      ) : (
        <div className="relative rounded-[2rem] bg-neutral-900 p-[6px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
          {/* botones laterales */}
          <span aria-hidden className="absolute -right-[3px] top-[22%] h-10 w-[3px] rounded-r bg-neutral-700" />
          <span aria-hidden className="absolute -right-[3px] top-[34%] h-6 w-[3px] rounded-r bg-neutral-700" />
          <div className="relative aspect-[480/977] overflow-hidden rounded-[1.6rem] bg-black">
            {slides}
            <span aria-hidden className="absolute left-1/2 top-2 z-10 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
          </div>
        </div>
      )}
      {screens.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
          {screens.map((s, n) => (
            <span
              key={s}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{ width: n === i ? 16 : 6, backgroundColor: n === i ? (accent ?? 'hsl(var(--live))') : 'hsl(var(--foreground) / 0.2)' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
