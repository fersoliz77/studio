'use client';

import { useState } from 'react';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { firebase } from '@/lib/firebase';
import { useAuth } from '@/lib/portal/auth';
import { usePortalT, type PortalKey } from '@/lib/portal/i18n';
import { PageLoading } from './shell';

type Mode = 'signin' | 'signup' | 'reset';

function errorKey(e: unknown): PortalKey {
  const code = (e as { code?: string })?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'errInvalid';
  if (code.includes('email-already-in-use')) return 'errInUse';
  if (code.includes('weak-password')) return 'errWeak';
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'errPopup';
  return 'errGeneric';
}

export function LoginCard({ title, lead }: { title?: string; lead?: string }) {
  const { t } = usePortalT();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PortalKey | null>(null);
  const [info, setInfo] = useState<PortalKey | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setBusy(false);
    }
  };

  const google = () =>
    run(async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(firebase().auth, provider);
    });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { auth } = firebase();
    if (mode === 'reset') {
      return run(async () => {
        await sendPasswordResetEmail(auth, email.trim()).catch(() => undefined);
        setInfo('resetSent');
      });
    }
    if (mode === 'signup') {
      if (password.length < 8) return setError('errWeak');
      return run(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
        await sendEmailVerification(cred.user, { url: `${window.location.origin}${window.location.pathname}` });
      });
    }
    return run(() => signInWithEmailAndPassword(auth, email.trim(), password));
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14 md:py-20">
      <div className="rounded-3xl border bg-card p-7 shadow-sm md:p-9">
        <h1 className="font-headline text-3xl font-bold tracking-tight">{title || t('loginTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{lead || t('loginLead')}</p>

        {mode !== 'reset' && (
          <>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="mt-7 w-full gap-3 border-[#dadce0] bg-white font-medium text-[#1f1f1f] shadow-none hover:bg-[#f8fafd] hover:text-[#1f1f1f] focus-visible:ring-[#4285f4]"
              onClick={google}
              disabled={busy}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
                <path fill="#4285F4" d="M21.35 11.1H12v3.8h5.35c-.23 1.23-.93 2.27-1.98 2.97v2.46h3.2c1.87-1.72 2.95-4.25 2.95-7.23 0-.7-.06-1.37-.17-2z" />
                <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.45l-3.2-2.46c-.9.6-2.05.96-3.41.96-2.62 0-4.84-1.77-5.63-4.14H3.08v2.54A10 10 0 0 0 12 22z" />
                <path fill="#FBBC05" d="M6.37 13.91A6 6 0 0 1 6.05 12c0-.66.11-1.3.32-1.91V7.55H3.08A10 10 0 0 0 2 12c0 1.61.39 3.13 1.08 4.45l3.29-2.54z" />
                <path fill="#EA4335" d="M12 5.95c1.47 0 2.79.51 3.82 1.51l2.87-2.87C16.96 2.98 14.7 2 12 2a10 10 0 0 0-8.92 5.55l3.29 2.54C7.16 7.72 9.38 5.95 12 5.95z" />
              </svg>
              {t('google')}
            </Button>
            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t('or')}
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        <form onSubmit={submit} className={mode === 'reset' ? 'mt-7 space-y-4' : 'space-y-4'}>
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <Label htmlFor="name">{t('name')}</Label>
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">{t('email')}</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t('password')}</Label>
                {mode === 'signin' && (
                  <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setMode('reset')}>
                    {t('forgot')}
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'signup' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          {mode === 'signup' && <p className="text-xs text-muted-foreground">{t('useInvitedEmail')}</p>}

          {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
          {info && <p role="status" className="text-sm text-live">{t(info)}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {mode === 'signin' ? t('signIn') : mode === 'signup' ? t('signUp') : t('sendReset')}
          </Button>
        </form>

        <div className="mt-5 text-center text-sm">
          {mode === 'signin' && (
            <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setMode('signup')}>
              {t('noAccount')}
            </button>
          )}
          {mode !== 'signin' && (
            <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setMode('signin')}>
              {mode === 'signup' ? t('haveAccount') : t('backToLogin')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function VerifyEmailCard() {
  const { t } = usePortalT();
  const { user, refresh, signOut } = useAuth();
  const [msg, setMsg] = useState<PortalKey | null>(null);
  const [busy, setBusy] = useState(false);

  const check = async () => {
    setBusy(true);
    const ok = await refresh();
    setBusy(false);
    if (!ok) setMsg('verifyStill');
  };
  const resend = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await sendEmailVerification(user, { url: window.location.href });
      setMsg('verifyResent');
    } catch {
      setMsg('errGeneric');
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <div className="rounded-3xl border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-live/10 text-live">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-5 font-headline text-2xl font-bold">{t('verifyTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('verifyText', { email: user?.email || '' })}</p>
        {msg && <p role="status" className="mt-4 text-sm">{t(msg)}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={check} disabled={busy}>{t('verifyDone')}</Button>
          <Button variant="outline" onClick={resend} disabled={busy}>{t('verifyResend')}</Button>
          <Button variant="ghost" onClick={signOut}>{t('signOut')}</Button>
        </div>
      </div>
    </div>
  );
}

// Envuelve una página que necesita sesión con correo confirmado.
export function RequireSession({ children, loginTitle, loginLead }: { children: React.ReactNode; loginTitle?: string; loginLead?: string }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoading />;
  if (!user) return <LoginCard title={loginTitle} lead={loginLead} />;
  if (!user.emailVerified) return <VerifyEmailCard />;
  return <>{children}</>;
}
