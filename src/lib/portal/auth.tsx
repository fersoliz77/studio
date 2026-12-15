'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { firebase } from '@/lib/firebase';

interface AuthState {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  email: string;
  refresh: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

// Solo las reglas de Firestore saben quién es admin: si deja leer adminProbe, lo es.
async function probeAdmin(): Promise<boolean> {
  try {
    await getDoc(doc(firebase().db, 'adminProbe', 'check'));
    return true;
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const { auth } = firebase();
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setIsAdmin(u?.emailVerified ? await probeAdmin() : false);
      setLoading(false);
    });
  }, []);

  // Después de confirmar el correo hay que recargar el usuario y el token.
  const refresh = useCallback(async () => {
    const { auth } = firebase();
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const u = auth.currentUser;
    setUser(Object.assign(Object.create(Object.getPrototypeOf(u)), u));
    setIsAdmin(u.emailVerified ? await probeAdmin() : false);
    return u.emailVerified;
  }, []);

  const signOut = useCallback(async () => {
    await fbSignOut(firebase().auth);
  }, []);

  return (
    <Ctx.Provider
      value={{ user, loading, isAdmin, email: (user?.email || '').toLowerCase(), refresh, signOut }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fuera de AuthProvider');
  return v;
}
