'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, ArrowRight } from 'lucide-react';
import { ROUTES } from '@/lib/utils';

interface GuestGateModalProps {
  open: boolean;
  actionLabel?: string;
  onClose: () => void;
}

export function GuestGateModal({ open, actionLabel, onClose }: GuestGateModalProps) {
  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          maxWidth: 420,
          width: '100%',
          padding: 24,
          textAlign: 'center',
          background: 'var(--color-bg-elevated)',
          color: 'var(--color-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            background: 'var(--color-primary-subtle)',
            color: 'var(--color-primary-text)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <Lock size={22} />
        </div>
        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8, color: 'var(--color-text)' }}>
          Create a free Growly account to access this feature.
        </h3>
        <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', marginBottom: 18, lineHeight: 1.5 }}>
          {actionLabel
            ? `Sign up or sign in to ${actionLabel} and unlock interactive collaboration on Growly.`
            : 'Sign up or sign in to interact with posts, connect with professionals, join live sessions, and collaborate.'}
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href={ROUTES.register} className="btn btn-primary btn-sm">
            Create Free Account <ArrowRight size={14} />
          </Link>
          <Link href={ROUTES.login} className="btn btn-outline btn-sm">
            Sign in
          </Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
