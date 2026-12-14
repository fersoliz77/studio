import React, { useState, useRef } from 'react';
import emailjs from '@emailjs/browser';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import Image from 'next/image';
import { FaEnvelope, FaPaperPlane, FaWhatsapp } from 'react-icons/fa';
import { useToast } from "@/components/ui/use-toast";
import { RevealWords } from "./fx";

export function Contact() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [isSending, setIsSending] = useState(false);

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);

    if (form.current) {
      emailjs.sendForm('service_gmp5tx2', 'template_gjpugf9', form.current, 'UN9L4rz3vc2mZfQaX')
        .then((result) => {
            console.log(result.text);
            toast({
              title: t('toast.contactSuccess.title'),
              description: t('toast.contactSuccess.description'),
            });
            if (form.current) form.current.reset();
        }, (error) => {
            console.log(error.text);
            toast({
              title: t('toast.contactError.title'),
              description: t('toast.contactError.description'),
              variant: "destructive",
            });
        }).finally(() => {
          setIsSending(false);
        });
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
                  <Input name="from_name" aria-label={t('contact.namePlaceholder')} placeholder={t('contact.namePlaceholder')} required />
                  <Input type="email" name="from_email" aria-label={t('contact.emailPlaceholder')} placeholder={t('contact.emailPlaceholder')} required />
                  <Textarea name="message" aria-label={t('contact.messagePlaceholder')} placeholder={t('contact.messagePlaceholder')} rows={6} required />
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
