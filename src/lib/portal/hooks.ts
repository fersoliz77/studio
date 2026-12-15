'use client';

import { useEffect, useState } from 'react';
import { doc, onSnapshot, type Query } from 'firebase/firestore';
import { firebase } from '@/lib/firebase';

type State<T> = { data: T; loading: boolean; error: string | null };

// Escucha una consulta en tiempo real. `make` devuelve null mientras falten datos para armarla.
export function useLiveQuery<T>(make: () => Query | null, deps: unknown[]): State<T[]> {
  const [state, setState] = useState<State<T[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    const q = make();
    if (!q) {
      setState({ data: [], loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T), loading: false, error: null }),
      (e) => setState({ data: [], loading: false, error: e.code || e.message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

// Escucha un documento. data es null si no existe o no hay permiso (error lo dice).
export function useLiveDoc<T>(path: string | null): State<T | null> {
  const [state, setState] = useState<State<T | null>>({ data: null, loading: true, error: null });
  useEffect(() => {
    if (!path) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    return onSnapshot(
      doc(firebase().db, path),
      (snap) => setState({ data: snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null, loading: false, error: null }),
      (e) => setState({ data: null, loading: false, error: e.code || e.message }),
    );
  }, [path]);
  return state;
}
