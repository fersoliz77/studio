'use client';
/*
 * Efectos de movimiento reutilizables. Todos respetan "reducir movimiento"
 * del sistema: si está activo, se muestran quietos.
 */
import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Texto que aparece palabra por palabra, subiendo y desenfocado → nítido.
   El disparo lo detecta el contenedor (las palabras escondidas no se "ven" hasta animarse). */
export function RevealWords({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  return (
    <motion.span
      className={className}
      aria-label={text}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      transition={{ staggerChildren: 0.06, delayChildren: delay }}
    >
      {words.map((w, i) => (
        <span key={`${w}-${i}`} aria-hidden className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: '110%', opacity: 0, filter: 'blur(8px)' },
              show: { y: '0%', opacity: 1, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
            }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && '\u00A0'}
        </span>
      ))}
    </motion.span>
  );
}

/* Número que cuenta desde 0 cuando entra en pantalla. Respeta prefijo y separador ("+2,800"). */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const match = value.match(/^(\D*)([\d.,]+)(\D*)$/);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (!match || reduce || !inView) return;
    const [, pre, num, post] = match;
    const sep = num.includes(',') ? ',' : num.includes('.') ? '.' : '';
    const target = Number(num.replace(/[.,]/g, ''));
    const fmt = (n: number) => {
      const s = Math.round(n).toString();
      return sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : s;
    };
    const controls = animate(0, target, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => setShown(`${pre}${fmt(v)}${post}`),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return <span ref={ref} className={className}>{shown}</span>;
}

/* Tarjeta con una luz suave que sigue al mouse. */
export function Spotlight({ children, className, color = 'hsl(var(--live) / 0.14)' }: { children: React.ReactNode; className?: string; color?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={onMove} className={cn("group/spot relative overflow-hidden", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), ${color}, transparent 45%)` }}
      />
      {children}
    </div>
  );
}

/* Progreso de scroll de un elemento: 0 cuando asoma por abajo, 1 cuando sale por arriba. */
export function useElementScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  return { ref, progress: scrollYProgress };
}

/* Mueve un elemento más rápido o más lento que el scroll (profundidad). */
export function Parallax({ children, speed = 60, className, progress }: { children: React.ReactNode; speed?: number; className?: string; progress?: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const own = useElementScroll();
  const p = progress ?? own.progress;
  const y = useTransform(p, [0, 1], [speed, -speed]);
  return (
    <motion.div ref={progress ? undefined : own.ref} style={reduce ? undefined : { y }} className={className}>
      {children}
    </motion.div>
  );
}

/* Entra inclinado en 3D y se endereza a medida que sube por la pantalla. */
export function TiltIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.3, 1]);
  return (
    <div ref={ref} className={className} style={{ perspective: 1400 }}>
      <motion.div style={reduce ? undefined : { rotateX, scale, opacity, transformOrigin: 'center bottom' }}>
        {children}
      </motion.div>
    </div>
  );
}
