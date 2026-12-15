'use client';

import { useEffect, useState } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { firebase } from '@/lib/firebase';
import type { Project, ProjectStatus } from '@/lib/portal/types';

export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  proposal: 'Propuesta',
  active: 'En curso',
  paused: 'En pausa',
  done: 'Terminado',
};

export function ProjectDialog({
  open,
  onOpenChange,
  clientId,
  project,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  clientId: string;
  project?: Project | null;
  onSaved?: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('proposal');
  const [shared, setShared] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(project?.name || '');
    setSummary(project?.summary || '');
    setStatus(project?.status || 'proposal');
    setShared(project ? project.visibility === 'client' : true);
    setError('');
  }, [open, project]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Falta el nombre.');
    setBusy(true);
    try {
      const { db } = firebase();
      const data = {
        name: name.trim(),
        summary: summary.trim(),
        status,
        visibility: shared ? 'client' : 'private',
        updatedAt: serverTimestamp(),
      };
      if (project) {
        await updateDoc(doc(db, 'projects', project.id), data);
        onSaved?.(project.id);
      } else {
        const ref = await addDoc(collection(db, 'projects'), { ...data, clientId, createdAt: serverTimestamp() });
        onSaved?.(ref.id);
      }
      onOpenChange(false);
    } catch (err) {
      setError(`No se pudo guardar (${(err as { code?: string }).code || 'error'}).`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{project ? 'Editar proyecto' : 'Nuevo proyecto'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="p-name">Nombre</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Backplate Orders" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-summary">Resumen (lo ve el cliente)</Label>
            <Textarea id="p-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PROJECT_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
              <span className="text-sm">
                <span className="block font-medium">Visible para el cliente</span>
                <span className="text-xs text-muted-foreground">Si no, solo lo ves tú.</span>
              </span>
              <Switch checked={shared} onCheckedChange={setShared} />
            </label>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={busy}>{project ? 'Guardar' : 'Crear proyecto'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
