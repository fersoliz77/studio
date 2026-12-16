'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Send } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { firebase } from '@/lib/firebase';
import { usePortalT } from '@/lib/portal/i18n';
import { notifyFer } from '@/lib/portal/notify';
import { WIZARD, wizardLabel } from '@/lib/portal/quote-wizard';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

type Vals = Record<string, string | string[]>;

export default function CotizaPage() {
  const { t, lang } = usePortalT();
  const { t: tSite } = useTranslation();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [vals, setVals] = useState<Vals>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [details, setDetails] = useState('');
  const [trap, setTrap] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const openedAt = useRef(Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);

  const total = WIZARD.length + 1;
  const current = WIZARD[step];
  const pct = Math.round((step / total) * 100);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step, done]);

  const choose = (id: string) => {
    if (!current) return;
    setError('');
    if (current.type === 'one') {
      setVals((v) => ({ ...v, [current.id]: id }));
      setTimeout(() => setStep((s) => s + 1), reduce ? 0 : 260);
    } else {
      setVals((v) => {
        const cur = Array.isArray(v[current.id]) ? (v[current.id] as string[]) : [];
        return { ...v, [current.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
      });
    }
  };

  const next = () => {
    if (!current) return;
    const v = vals[current.id];
    if (current.type === 'one' ? !v : !(Array.isArray(v) && v.length)) {
      return setError(current.type === 'one' ? t('qPickOne') : t('qPickMany'));
    }
    setError('');
    setStep((s) => s + 1);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
    if (!name.trim() || !okEmail) return setError(t('qNeedContact'));
    setError('');
    // Anti-spam: campo trampa y tiempo mínimo. A un bot se le muestra el "gracias" igual.
    if (trap || Date.now() - openedAt.current < 4000) return setDone(true);
    setBusy(true);
    try {
      await addDoc(collection(firebase().db, 'leads'), {
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 200),
        ...(company.trim() ? { company: company.trim().slice(0, 160) } : {}),
        ...(details.trim() ? { details: details.trim().slice(0, 4000) } : {}),
        answers: vals,
        lang,
        createdAt: serverTimestamp(),
        status: 'new',
      });
      await notifyFer(
        `Nueva cotización: ${company.trim() || name.trim()}`,
        name.trim(),
        email.trim(),
        [
          ...WIZARD.map((s) => `${s.es}\n   → ${wizardLabel(s.id, vals[s.id])}`),
          details.trim() ? `\nDetalle:\n${details.trim()}` : '',
          '\nVer en: https://www.fersoliz.dev/admin',
        ].join('\n'),
      );
      setDone(true);
    } catch {
      setError(t('qError'));
    } finally {
      setBusy(false);
    }
  };

  const anim = reduce
    ? {}
    : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.25 } };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1 pt-28 pb-20 md:pt-36">
        <div className="container mx-auto max-w-2xl px-4 md:px-6">
          {!done && (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('qTitle')}</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-live transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs tabular-nums text-muted-foreground">{t('qStep', { n: Math.min(step + 1, total), total })}</span>
              </div>
              {step === 0 && <p className="mt-6 text-muted-foreground">{t('qLead')}</p>}
            </>
          )}

          <AnimatePresence mode="wait">
            {done ? (
              <motion.div key="done" {...anim} className="rounded-3xl border bg-card p-8 text-center md:p-12">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-live text-white">
                  <Check className="h-7 w-7" strokeWidth={3} />
                </div>
                <h1 ref={headingRef} tabIndex={-1} className="mt-6 font-headline text-3xl font-bold tracking-tight outline-none md:text-4xl">
                  {t('qThanksTitle', { name: name.trim().split(' ')[0] || '' })}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-muted-foreground">{t('qThanksText', { email: email.trim() })}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button asChild size="lg" className="gap-2">
                    <a href={`https://wa.me/${(tSite('contact.phone') as string).replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                      <FaWhatsapp className="h-4 w-4" />{t('qWhatsapp')}
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline"><Link href="/">{t('qHome')}</Link></Button>
                </div>
              </motion.div>
            ) : current ? (
              <motion.section key={current.id} {...anim} className="mt-8">
                <h1 ref={headingRef} tabIndex={-1} className="font-headline text-3xl font-bold tracking-tight text-balance outline-none md:text-4xl">
                  {current[lang]}
                </h1>
                {current.type === 'many' && <p className="mt-2 text-sm text-muted-foreground">{lang === 'es' ? current.hintEs : current.hintEn}</p>}
                <div className="mt-6 grid gap-2.5" role={current.type === 'one' ? 'radiogroup' : 'group'} aria-label={current[lang]}>
                  {current.options.map((o) => {
                    const v = vals[current.id];
                    const on = current.type === 'one' ? v === o.id : Array.isArray(v) && v.includes(o.id);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role={current.type === 'one' ? 'radio' : 'checkbox'}
                        aria-checked={on}
                        onClick={() => choose(o.id)}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border-[1.5px] bg-card px-4 py-4 text-left text-[15px] font-medium transition-all hover:-translate-y-px hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                          on && 'border-primary bg-primary/[0.04]',
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'grid h-5 w-5 shrink-0 place-items-center border-[1.5px] transition-colors',
                            current.type === 'one' ? 'rounded-full' : 'rounded-md',
                            on ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
                          )}
                        >
                          {on && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        {o[lang]}
                      </button>
                    );
                  })}
                </div>
                {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
                <div className="mt-8 flex items-center justify-between">
                  <Button variant="ghost" onClick={() => { setError(''); setStep((s) => Math.max(0, s - 1)); }} disabled={step === 0} className="gap-1.5">
                    <ArrowLeft className="h-4 w-4" />{t('qPrev')}
                  </Button>
                  <Button onClick={next} className="gap-1.5">{t('qNext')}<ArrowRight className="h-4 w-4" /></Button>
                </div>
              </motion.section>
            ) : (
              <motion.form key="contact" {...anim} onSubmit={send} className="mt-8 space-y-5" noValidate>
                <h1 ref={headingRef} tabIndex={-1} className="font-headline text-3xl font-bold tracking-tight outline-none md:text-4xl">
                  {t('qContactTitle')}
                </h1>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="w-name">{t('name')}</Label>
                    <Input id="w-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="w-email">{t('email')}</Label>
                    <Input id="w-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} required />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="w-company">{t('qCompany')}</Label>
                  <Input id="w-company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={160} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="w-details">{t('qDetails')}</Label>
                  <Textarea id="w-details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={4000} placeholder={t('qDetailsPh')} />
                </div>
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
                </div>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)} className="gap-1.5">
                    <ArrowLeft className="h-4 w-4" />{t('qPrev')}
                  </Button>
                  <Button type="submit" size="lg" disabled={busy} className="gap-2">
                    <Send className="h-4 w-4" />{busy ? t('qSending') : t('qSend')}
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
