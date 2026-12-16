import React, { useState, useRef } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import Image from 'next/image';
import { FaEnvelope, FaPaperPlane, FaWhatsapp } from 'react-icons/fa';
import { useToast } from "@/hooks/use-toast";
import { RevealWords } from "./fx";
import { firebase } from '@/lib/firebase';
import { notifyFer } from '@/lib/portal/notify';

export function Contact() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [isSending, setIsSending] = useState(false);
  // Anti-spam sin captcha: un campo trampa que una persona no ve, un tiempo mínimo
  // desde que se abre la página y un envío por minuto desde el mismo navegador.
  const openedAt = useRef(Date.now());

  const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.current) return;
    const data = new FormData(form.current);
    const looksLikeBot = !!data.get('website') || Date.now() - openedAt.current < 3000;
    const lastSent = Number(localStorage.getItem('contact:lastSent') || 0);

    if (looksLikeBot) {
      // A un bot se le responde como si hubiera salido bien, para que no reintente.
      toast({ title: t('toast.contactSuccess.title'), description: t('toast.contactSuccess.description') });
      form.current.reset();
      return;
    }
    if (Date.now() - lastSent < 60_000) {
      toast({ title: t('toast.contactWait.title'), description: t('toast.contactWait.description') });
      return;
    }

    setIsSending(true);
    try {
      await addDoc(collection(firebase().db, 'leads'), {
        name: String(data.get('from_name') ?? '').trim().slice(0, 120),
        email: String(data.get('from_email') ?? '').trim().slice(0, 200),
        details: String(data.get('message') ?? '').trim().slice(0, 4000),
        answers: {},
        lang: i18n.language.startsWith('es') ? 'es' : 'en',
        createdAt: serverTimestamp(),
        status: 'new',
      });
      await notifyFer(
        'Nuevo mensaje de contacto',
        String(data.get('from_name') ?? '').trim(),
        String(data.get('from_email') ?? '').trim(),
        `${String(data.get('message') ?? '').trim()}\n\nVer en: https://www.fersoliz.dev/admin`,
      );
      localStorage.setItem('contact:lastSent', String(Date.now()));
      toast({ title: t('toast.contactSuccess.title'), description: t('toast.contactSuccess.description') });
      form.current?.reset();
    } catch (error) {
      console.error('contact form', error);
      toast({ title: t('toast.contactError.title'), description: t('toast.contactError.description'), variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <section id="contact" className="scroll-mt-20 py-20 md:py-28 border-t">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          <motion.div variants={itemVariants}>
            <p className="text-sm font-semibold uppercase tracking-wider text-live">{t('contact.eyebrow')}</p>
            <h2 className="mt-3 font-headline text-4xl md:text-6xl font-bold tracking-tight text-balance">
              <RevealWords text={t('contact.title')} />
            </h2>
            <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{t('contact.description')}</p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg" className="h-12">
                <a href="https://wa.me/5491160390824" target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp className="mr-2 h-5 w-5" /> {t('contact.whatsapp')} · {t('contact.phone')}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12">
                <a href={`mailto:${t('contact.email')}`}>
                  <FaEnvelope className="mr-2 h-4 w-4" /> {t('contact.email')}
                </a>
              </Button>
            </div>

            <div className="mt-12 flex items-start gap-5 rounded-2xl border bg-card p-5">
              <Image
                src="/profile.png"
                alt={t('contact.aboutName')}
                width={72}
                height={72}
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
              <div>
                <p className="font-semibold">{t('contact.aboutName')}</p>
                <p className="text-sm text-muted-foreground">{t('contact.aboutRole')} · {t('contact.location')}</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{t('contact.aboutText')}</p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>{t('contact.formTitle')}</CardTitle>
                <CardDescription>{t('contact.formDescription')}</CardDescription>
              </CardHeader>
              <CardContent>
                <form ref={form} onSubmit={sendEmail} className="space-y-4">
                  {/* Campo trampa: oculto para personas, los bots lo completan */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
                  </div>
                  <Input name="from_name" aria-label={t('contact.namePlaceholder')} placeholder={t('contact.namePlaceholder')} maxLength={120} required />
                  <Input type="email" name="from_email" aria-label={t('contact.emailPlaceholder')} placeholder={t('contact.emailPlaceholder')} maxLength={200} required />
                  <Textarea name="message" aria-label={t('contact.messagePlaceholder')} placeholder={t('contact.messagePlaceholder')} rows={6} maxLength={4000} required />
                  <Button type="submit" size="lg" className="w-full" disabled={isSending}>
                    <FaPaperPlane className="mr-2 h-4 w-4" /> {isSending ? t('contact.sendingMessage') : t('contact.sendMessage')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
