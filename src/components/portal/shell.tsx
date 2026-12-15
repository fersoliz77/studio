'use client';

import Link from 'next/link';
import Image from 'next/image';
import { LogOut } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/portal/auth';
import { usePortalT } from '@/lib/portal/i18n';

export function PortalShell({
  children,
  area,
  showLanguage = true,
}: {
  children: React.ReactNode;
  area: string;
  showLanguage?: boolean;
}) {
  const { user, signOut } = useAuth();
  const { t } = usePortalT();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 font-headline font-bold tracking-tight">
              <Image src="/profile.png" alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
              <span className="hidden sm:inline">Fer Soliz</span>
            </Link>
            <span aria-hidden className="text-muted-foreground/50">/</span>
            <span className="truncate text-sm font-medium text-muted-foreground">{area}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {showLanguage && <LanguageToggle />}
            {user && (
              <>
                <span className="hidden md:inline max-w-[220px] truncate text-sm text-muted-foreground">{user.email}</span>
                <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('signOut')}</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

export function PageLoading() {
  const { t } = usePortalT();
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground" role="status">
      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground" />
      {t('loading')}
    </div>
  );
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/50 p-10 text-center">
      <p className="font-headline text-xl font-semibold">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{text}</p>}
      {children && <div className="mt-5 flex justify-center gap-2">{children}</div>}
    </div>
  );
}
