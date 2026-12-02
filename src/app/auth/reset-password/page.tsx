'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { extractErrorMessage } from '@/lib/apiClient';
import { ROUTES } from '@/lib/utils';
import styles from '../auth.module.css';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Missing or invalid reset token. Request a new password reset link.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setError(extractErrorMessage(json, 'Failed to reset password.'));
        return;
      }
      setDone(true);
      setTimeout(() => router.push(ROUTES.login), 1500);
    } catch (err) {
      setError(extractErrorMessage(err, 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.formContainer}>
      <Link href={ROUTES.login} className={styles.forgotLink} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
        <ArrowLeft size={15} /> Back to login
      </Link>

      <div className={styles.formHeader}>
        <h1 className={styles.formTitle}>Create new password</h1>
        <p className={styles.formSubtitle}>Choose a strong password for your Growly account.</p>
      </div>

      {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}

      {done ? (
        <div style={{ padding: 16, borderRadius: 10, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <CheckCircle2 size={18} /> Password updated
          </div>
          <p style={{ fontSize: '0.9rem', marginTop: 6 }}>Redirecting you to login...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.formFields}>
          <div className="form-group">
            <label className="form-label" htmlFor="new-password">
              <Lock size={14} style={{ display: 'inline', marginRight: 6 }} />
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="confirm-password">Confirm Password</label>
            <input
              id="confirm-password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat new password"
              className="form-input"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={submitting}>
            {submitting ? 'Updating password...' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className={styles.authPage}>
      <div className={styles.leftPanel}>
        <div className={styles.leftContent}>
          <Link href={ROUTES.landing} className={styles.logoLink}>
            <span className={styles.logoLabel}>Growly</span>
          </Link>
          <h2 className={styles.leftTitle}>Almost back in.</h2>
          <p className={styles.leftSubtitle}>Set your new password to resume collaborating and learning on Growly.</p>
        </div>
        <div className={styles.leftBgPattern} />
      </div>
      <div className={styles.rightPanel}>
        <Suspense fallback={<div className={styles.formContainer}>Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
