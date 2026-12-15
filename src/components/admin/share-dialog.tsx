'use client';

import { useEffect, useState } from 'react';
import { deleteField, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Check, ClipboardCopy, Copy, ExternalLink, Link2, Link2Off, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { firebase } from '@/lib/firebase';
import { useLiveDoc } from '@/lib/portal/hooks';
import { gmailComposeUrl, mailtoUrl, shareEmail } from '@/lib/portal/share-email';
import { countQuestions, type Client, type QuestionnaireItem, type Share } from '@/lib/portal/types';

/** 24 bytes aleatorios en base64url: 32 caracteres, imposible de adivinar. */
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function linkFor(token: string) {
  return `${window.location.origin}/r/${token}`;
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
  const [copied, setCopied] = useState<'' | 'link' | 'mail'>('');

  useEffect(() => {
    if (open) setLabel(client?.name || '');
  }, [open, client?.name]);

  if (!item) return null;
  const active = !!item.shareToken && share.data?.active === true;
  const url = active ? linkFor(item.shareToken!) : '';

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

  const { subject, body } = shareEmail({
    name: share.data?.label || label,
    projectName,
    title: item.title,
    url,
    questions: countQuestions(item.sections || []),
    sections: (item.sections || []).length,
  });
  const to = client?.emails || [];

  const copy = async (what: 'link' | 'mail') => {
    await navigator.clipboard.writeText(what === 'link' ? url : `Asunto: ${subject}\n\n${body}`);
    setCopied(what);
    setTimeout(() => setCopied(''), 1600);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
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
              <Button type="button" variant="outline" onClick={() => copy('link')} className="shrink-0 gap-1.5">
                {copied === 'link' ? <Check className="h-4 w-4 text-live" /> : <Copy className="h-4 w-4" />}
                {copied === 'link' ? 'Copiado' : 'Copiar'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Para: <strong>{share.data?.label || 'sin nombre'}</strong> · sus respuestas se firman como “{share.data?.label || 'Link'} · link”.
            </p>
            <div className="rounded-xl border bg-muted/30">
              <div className="border-b px-3.5 py-2.5 text-xs">
                <p><span className="text-muted-foreground">Para:</span> {to.length ? to.join(', ') : <em className="text-muted-foreground">agrega su correo en el cliente</em>}</p>
                <p className="mt-0.5"><span className="text-muted-foreground">Asunto:</span> <strong>{subject}</strong></p>
              </div>
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap px-3.5 py-3 font-sans text-[13px] leading-relaxed">{body}</pre>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="gap-2">
                <a href={gmailComposeUrl(to, subject, body)} target="_blank" rel="noopener noreferrer">
                  <Mail className="h-4 w-4" />Abrir en Gmail
                </a>
              </Button>
              <Button asChild variant="outline" className="gap-2">
                <a href={mailtoUrl(to, subject, body)}><Mail className="h-4 w-4" />Otro programa</a>
              </Button>
              <Button type="button" variant="outline" onClick={() => copy('mail')} className="gap-2">
                {copied === 'mail' ? <Check className="h-4 w-4 text-live" /> : <ClipboardCopy className="h-4 w-4" />}
                {copied === 'mail' ? 'Copiado' : 'Copiar email'}
              </Button>
              <Button asChild variant="ghost" className="gap-2">
                <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Ver como {share.data?.label || 'el cliente'}</a>
              </Button>
            </div>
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
