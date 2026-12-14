'use client';
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { products } from "@/content/products";
import { featuredSkills, skillCategories, skills, text, type Skill, type SkillCategory } from "@/content/skills";
import { Spotlight } from "./fx";
import { cn } from "@/lib/utils";

const productByName = Object.fromEntries(products.map((p) => [p.name, p]));

function SkillCard({ skill, lang, index }: { skill: Skill; lang: string; index: number }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const Icon = skill.icon;
  const color = skill.color;
  const used = skill.products ?? [];

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ duration: 0.4, delay: index * 0.03, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -3 }}
      className="list-none"
    >
      <Spotlight
        color={color ? `${color}26` : 'hsl(var(--live) / 0.12)'}
        className="flex h-full items-center gap-3.5 rounded-2xl border bg-card p-3.5 pr-4 transition-colors hover:border-foreground/20"
      >
        {/* Logo real, sobre un fondo suave de su color */}
        <span
          className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-foreground/[0.06]"
          style={{ background: color ? `linear-gradient(145deg, ${color}24, ${color}0d)` : 'hsl(var(--muted))' }}
        >
          <Icon className="h-[22px] w-[22px]" style={{ color: color ?? 'hsl(var(--foreground))' }} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-tight">{text(skill.name, lang)}</span>
          {used.length > 0 ? (
            <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground" title={used.join(' · ')}>
              <span className="flex -space-x-0.5">
                {used.map((name) => (
                  <span key={name} className="h-2 w-2 rounded-full ring-2 ring-card" style={{ backgroundColor: productByName[name]?.accent }} />
                ))}
              </span>
              {used.length === products.length
                ? t('how.skillsInAll')
                : t('how.skillsIn', { count: used.length })}
            </span>
          ) : skill.note ? (
            <span className="mt-1 block text-xs text-muted-foreground">{text(skill.note, lang)}</span>
          ) : null}
        </span>
      </Spotlight>
    </motion.li>
  );
}

export function SkillsTabs() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language ?? 'es';
  const [active, setActive] = useState<SkillCategory | 'featured'>('featured');
  const barRef = useRef<HTMLDivElement>(null);

  const list = useMemo(
    () => (active === 'featured' ? featuredSkills : skills.filter((s) => s.category === active)),
    [active]
  );

  const select = (id: SkillCategory | 'featured', el: HTMLButtonElement) => {
    setActive(id);
    // Llevar la pestaña elegida al centro de la barra (en celular la barra se desliza).
    const bar = barRef.current;
    if (bar) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        ref={barRef}
        role="tablist"
        aria-label={t('how.toolsTitle')}
        className="relative -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
      >
        {skillCategories.map((c) => {
          const selected = c.id === active;
          const count = c.id === 'featured' ? featuredSkills.length : skills.filter((s) => s.category === c.id).length;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={selected}
              onClick={(e) => select(c.id, e.currentTarget)}
              className={cn(
                "relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-live",
                selected ? "text-background" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {selected && (
                <motion.span
                  layoutId="skills-tab-pill"
                  className="absolute inset-0 -z-0 rounded-full bg-foreground shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {text(c.label, lang)}
                <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", selected ? "bg-background/20" : "bg-muted")}>{count}</span>
              </span>
            </button>
          );
        })}
      </div>

      <motion.ul layout className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((s, i) => (
            <SkillCard key={`${active}-${s.id}`} skill={s} lang={lang} index={i} />
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}
