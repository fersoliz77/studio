'use client';

import { useEffect, useState } from 'react';
import { deleteField, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Check, Copy, ExternalLink, Link2, Link2Off, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { firebase } from '@/lib/firebase';
import { useLiveDoc } from '@/lib/portal/hooks';
import type { Client, QuestionnaireItem, Share } from '@/lib/portal/types';

/** 24 bytes aleatorios en base64url: 32 caracteres, imposible de adivinar. */
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function linkFor(token: string) {
  return `${window.location.origin}/r/${token}`;
}

function mailto(to: string[], subject: string, body: string) {
  const q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return `mailto:${to.map(encodeURIComponent).join(',')}?${q}`;
}

export function ShareDialog({
  open,
  onOpenChange,
  item,
  client,
  projectName,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: QuestionnaireItem | null;
  client: Client | null;
  projectName: string;
}) {
  const { db } = firebase();
  const { toast } = useToast();
  const share = useLiveDoc<Share>(item?.shareToken ? `shares/${item.shareToken}` : null);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setLabel(client?.name || '');
  }, [open, client?.name]);

  if (!item) return null;
  const active = !!item.shareToken && share.data?.active === true;
  const url = active ? linkFor(item.shareToken!) : '';
  const firstName = (share.data?.label || label || '').trim().split(' ')[0];

  const create = async () => {
    setBusy(true);
    try {
      const token = newToken();
      const b = writeBatch(db);
      b.set(doc(db, 'shares', token), {
        itemId: item.id,
        projectId: item.projectId,
        clientId: item.clientId,
        label: label.trim().slice(0, 80),
        active: true,
        createdAt: serverTimestamp(),
      });
      b.update(doc(db, 'items', item.id), { shareToken: token, updatedAt: serverTimestamp() });
      await b.commit();
    } catch (e) {
      console.error(e);
      toast({ variant: 'destructive', title: 'No se pudo crear el link' });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    if (!item.shareToken) return;
    if (!confirm('¿Desactivar el link? Quien lo tenga ya no va a poder abrirlo. Las respuestas quedan guardadas.')) return;
    setBusy(true);
    try {
      const b = writeBatch(db);
      b.update(doc(db, 'shares', item.shareToken), { active: false });
      b.update(doc(db, 'items', item.id), { shareToken: deleteField(), updatedAt: serverTimestamp() });
      await b.commit();
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const subject = `${item.title} · ${projectName}`;
  const body = [
    `Hola${firstName ? ` ${firstName}` : ''}:`,
    '',
    `Te dejo las preguntas que necesito para cerrar el alcance de ${projectName}. Son de opción múltiple, marqué la que recomiendo en cada una y se guardan solas, así que puedes hacerlas en partes:`,
    '',
    url,
    '',
    'No hace falta crear cuenta. Cualquier duda me escribes.',
    '',
    'Gracias,',
    'Fer',
  ].join('\n');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Link para responder sin cuenta</DialogTitle>
          <DialogDescription>
            Quien tenga el link puede ver y responder <strong>solo este cuestionario</strong>. Las respuestas llegan acá, igual que
            desde el portal. Lo puedes desactivar cuando quieras.
          </DialogDescription>
        </DialogHeader>

        {active ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Link" className="font-mono text-xs" />
              <Button type="button" variant="outline" onClick={copy} className="shrink-0 gap-1.5">
                {copied ? <Check className="h-4 w-4 text-live" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copiado' : 'Copiar'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Para: <strong>{share.data?.label || 'sin nombre'}</strong> · sus respuestas se firman como “{share.data?.label || 'Link'} · link”.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="gap-2">
                <a href={mailto(client?.emails || [], subject, body)}>
                  <Mail className="h-4 w-4" />Enviar por email
                </a>
              </Button>
              <Button asChild variant="outline" className="gap-2">
                <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Abrir</a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              “Enviar por email” abre tu correo con el mensaje armado
              {client?.emails?.length ? ` para ${client.emails.join(', ')}` : ''}. Lo revisas y lo mandas desde tu cuenta.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="share-label">¿Para quién es?</Label>
            <Input id="share-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder="Angelo" />
            <p className="text-xs text-muted-foreground">Aparece en el saludo y firma sus respuestas.</p>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {active ? (
            <Button variant="ghost" onClick={disable} disabled={busy} className="gap-2 text-destructive hover:text-destructive">
              <Link2Off className="h-4 w-4" />Desactivar link
            </Button>
          ) : (
            <span />
          )}
          {active ? (
            <Button variant="outline" onClick={() => onOpenChange(false)}>Listo</Button>
          ) : (
            <Button onClick={create} disabled={busy || !label.trim()} className="gap-2">
              <Link2 className="h-4 w-4" />{busy ? 'Creando…' : 'Crear link'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
