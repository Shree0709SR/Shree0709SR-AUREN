'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Lock, Play } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/utils';

interface AuthGuardProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  standalone?: boolean;
}

export function AuthGuard({
  children,
  title = 'Sign in to continue on Growly',
  description = 'This section contains member profiles, skills, learning tracks, and private collaboration tools. Sign in or create a free account to continue.',
  standalone = false,
}: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname() || ROUTES.home;

  if (isLoading) {
    const loader = (
      <div className="container" style={{ paddingTop: 32, paddingBottom: 32 }}>
        <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Checking session…
        </div>
      </div>
    );
    return standalone ? loader : <AppShell>{loader}</AppShell>;
  }

  if (!user) {
    const nextQuery = `?next=${encodeURIComponent(pathname)}`;
    const gate = (
      <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
        <div
          className="card"
          style={{
            maxWidth: 540,
            margin: '24px auto',
            padding: '36px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--color-primary-subtle)',
              color: 'var(--color-primary-text, var(--color-primary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Lock size={24} />
          </div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text)' }}>
            {title}
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6, maxWidth: 440 }}>
            {description}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 6, width: '100%' }}>
            <Link href={`${ROUTES.login}${nextQuery}`} className="btn btn-primary">
              Sign in <ArrowRight size={15} />
            </Link>
            <Link href={`${ROUTES.register}${nextQuery}`} className="btn btn-outline">
              Create free account
            </Link>
            <Link href={ROUTES.demo} className="btn btn-ghost">
              <Play size={14} /> See a demo
            </Link>
          </div>
        </div>
      </div>
    );
    return standalone ? gate : <AppShell>{gate}</AppShell>;
  }

  return <>{children}</>;
}

export default AuthGuard;
