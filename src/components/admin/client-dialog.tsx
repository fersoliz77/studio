'use client';

import { useEffect, useState } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { firebase } from '@/lib/firebase';
import type { Client } from '@/lib/portal/types';

export function parseEmails(text: string) {
  return Array.from(
    new Set(
      text
        .split(/[\s,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)),
    ),
  );
}

export function ClientDialog({
  open,
  onOpenChange,
  client,
  prefill,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  client?: Client | null;
  prefill?: Partial<Pick<Client, 'name' | 'company'>> & { emails?: string[] };
  onSaved?: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [emails, setEmails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const src = client || prefill || {};
    setName(src.name || '');
    setCompany(src.company || '');
    setEmails((src.emails || []).join('\n'));
    setError('');
  }, [open, client, prefill]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = parseEmails(emails);
    if (!name.trim()) return setError('Falta el nombre.');
    setBusy(true);
    try {
      const data = { name: name.trim(), company: company.trim(), emails: list };
      const { db } = firebase();
      if (client) {
        await updateDoc(doc(db, 'clients', client.id), data);
        onSaved?.(client.id);
      } else {
        const ref = await addDoc(collection(db, 'clients'), { ...data, createdAt: serverTimestamp() });
        onSaved?.(ref.id);
      }
      onOpenChange(false);
    } catch (err) {
      setError(`No se pudo guardar (${(err as { code?: string }).code || 'error'}).`);
    } finally {
      setBusy(false);
    }
  };

  const valid = parseEmails(emails);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{client ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
            <DialogDescription>
              Los correos de la lista pueden entrar al portal (con Google o creando su cuenta) y ven solo lo que marques como visible.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="c-name">Nombre</Label>
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Angelo" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-company">Empresa</Label>
            <Input id="c-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="GetBackplate" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-emails">Correos con acceso (uno por línea)</Label>
            <Textarea id="c-emails" value={emails} onChange={(e) => setEmails(e.target.value)} rows={4} placeholder={'angelo@empresa.com\nsocio@empresa.com'} />
            <p className="text-xs text-muted-foreground">{valid.length} correo(s) válido(s).</p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={busy}>{client ? 'Guardar' : 'Crear cliente'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
