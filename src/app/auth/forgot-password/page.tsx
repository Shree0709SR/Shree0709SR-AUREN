'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { extractErrorMessage } from '@/lib/apiClient';
import { ROUTES } from '@/lib/utils';
import styles from '../auth.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [demoLink, setDemoLink] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentMessage('');
    setDemoLink('');

    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setError(extractErrorMessage(json, 'Could not send reset email.'));
        return;
      }
      setSentMessage(
        extractErrorMessage(json.data?.message, 'Password reset instructions have been sent to your registered email.')
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.leftPanel}>
        <div className={styles.leftContent}>
          <Link href={ROUTES.landing} className={styles.logoLink}>
            <span className={styles.logoLabel}>Growly</span>
          </Link>
          <h2 className={styles.leftTitle}>Reset your password securely.</h2>
          <p className={styles.leftSubtitle}>
            We will send a time-limited reset link directly to your registered email ID.
          </p>
        </div>
        <div className={styles.leftBgPattern} />
      </div>

      <div className={styles.rightPanel}>
        <div className={styles.formContainer}>
          <Link href={ROUTES.login} className={styles.forgotLink} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <ArrowLeft size={15} /> Back to login
          </Link>

          <div className={styles.formHeader}>
            <h1 className={styles.formTitle}>Forgot password</h1>
            <p className={styles.formSubtitle}>
              Enter your registered email ID to receive a password reset link.
            </p>
          </div>

          {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}

          {sentMessage ? (
            <div style={{ padding: 16, borderRadius: 10, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, marginBottom: 6 }}>
                <CheckCircle2 size={18} /> Reset link ready
              </div>
              <p style={{ fontSize: '0.9rem', margin: 0 }}>{sentMessage}</p>
              {demoLink && (
                <div style={{ marginTop: 10, fontSize: '0.85rem' }}>
                  <strong>Demo Mode Reset Link:</strong>{' '}
                  <Link href={demoLink.replace(/^https?:\/\/[^/]+/, '')} style={{ textDecoration: 'underline' }}>
                    Open Reset Password Page
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.formFields}>
              <div className="form-group">
                <label className="form-label" htmlFor="forgot-email">
                  <Mail size={14} style={{ display: 'inline', marginRight: 6 }} />
                  Registered Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="form-input"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={submitting}>
                {submitting ? 'Sending reset link...' : 'Send Reset Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
