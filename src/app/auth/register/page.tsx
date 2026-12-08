'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, CheckCircle, ShieldCheck } from 'lucide-react';
import type { CountryCode } from 'libphonenumber-js';
import { useAuth } from '@/contexts/AuthContext';
import { extractErrorMessage } from '@/lib/apiClient';
import { formatIndianDisplay, SUPPORTED_COUNTRIES, validateMobileNumber } from '@/lib/phone';
import { intentOptions } from '@/lib/mockData';
import { getSafeRedirectPath, ROUTES } from '@/lib/utils';
import styles from '../auth.module.css';

type Step = 'account' | 'intent' | 'verify' | 'loading';

export default function RegisterPage() {
  const { register, refreshUser } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>('account');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [verifyChannel, setVerifyChannel] = useState<'sms' | 'email'>('sms');
  const [verifyOtp, setVerifyOtp] = useState('');
  const [verifyInfo, setVerifyInfo] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifySent, setVerifySent] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [nextPath, setNextPath] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const n = params.get('next');
    if (n) setNextPath(getSafeRedirectPath(n, ROUTES.home));
  }, []);

  const [form, setForm] = useState({
    name: '',
    email: '',
    countryCode: 'IN' as CountryCode,
    phone: '',
    password: '',
    isAdult: false,
    agreeTerms: false,
    intent: '',
  });

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const t = window.setInterval(() => setVerifyCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [verifyCooldown]);

  const setField = (key: string, val: string | boolean) =>
    setForm(f => ({ ...f, [key]: val }));

  const validateAccount = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 2) errs.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    const phoneCheck = validateMobileNumber(form.phone, form.countryCode);
    if (!phoneCheck.valid) {
      errs.phone = phoneCheck.error || 'Enter a valid mobile number (+91 XXXXX XXXXX).';
    }
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (!form.isAdult) errs.isAdult = 'You must confirm you are 18 or older.';
    if (!form.agreeTerms) errs.agreeTerms = 'Please accept the terms to continue.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateAccount()) setStep('intent');
  };

  const handleSubmit = async (intent?: string) => {
    setLoading(true);
    setStep('loading');
    try {
      const phoneCheck = validateMobileNumber(form.phone, form.countryCode);
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        countryCode: form.countryCode,
        phone: phoneCheck.e164 || form.phone.trim(),
        password: form.password,
        intent: intent ?? form.intent,
      });
      setStep('verify');
    } catch (err) {
      setErrors({ general: extractErrorMessage(err) });
      setStep('account');
    } finally {
      setLoading(false);
    }
  };

  const handleSendVerifyOtp = async () => {
    if (verifyCooldown > 0) return;
    setVerifyError('');
    setVerifyInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-contact/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: verifyChannel }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setVerifyError(extractErrorMessage(json, 'Could not send verification code.'));
        return;
      }
      setVerifySent(true);
      setVerifyCooldown(Number(json.data?.cooldownSeconds ?? 60));
      setVerifyInfo(extractErrorMessage(json.data?.message, 'Verification code sent.'));
    } catch (err) {
      setVerifyError(extractErrorMessage(err, 'Network error while sending verification code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');
    if (!/^\d{6}$/.test(verifyOtp.trim())) {
      setVerifyError('Enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-contact/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: verifyChannel, otp: verifyOtp.trim() }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setVerifyError(extractErrorMessage(json, 'Verification failed.'));
        return;
      }
      await refreshUser();
      router.push(nextPath ? `${ROUTES.onboarding}?next=${encodeURIComponent(nextPath)}` : ROUTES.onboarding);
    } catch (err) {
      setVerifyError(extractErrorMessage(err, 'Network error while verifying code.'));
    } finally {
      setLoading(false);
    }
  };

  const valuePoints = [
    { icon: '🔄', text: 'Swap skills 1-on-1, completely free' },
    { icon: '🎤', text: 'Join live webinars and events instantly' },
    { icon: '🤝', text: 'Find teammates and work on real projects' },
  ];

  return (
    <div className={styles.authPage}>
      {/* Left panel */}
      <div className={styles.leftPanel}>
        <div className={styles.leftContent}>
          <Link href={ROUTES.landing} className={styles.logoLink}>
            <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
              <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M20 10C20 13.31 17.31 16 14 16" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="8" cy="18" r="2.5" fill="white"/>
              <circle cx="20" cy="10" r="2.5" fill="rgba(255,255,255,0.7)"/>
            </svg>
            <span className={styles.logoLabel}>Growly</span>
          </Link>
          <h2 className={styles.leftTitle}>Learn, collaborate,<br/>Grow together.</h2>
          <p className={styles.leftSubtitle}>
            India&apos;s professional platform for skill swaps, live learning and real collaboration.
          </p>
          <div className={styles.valuePoints}>
            {valuePoints.map((p, i) => (
              <div key={i} className={styles.valuePoint}>
                <span className={styles.valueEmoji}>{p.icon}</span>
                <span>{p.text}</span>
              </div>
            ))}
          </div>
          <div className={styles.leftDemoLink}>
            <Link href={ROUTES.demo} className={styles.demoLinkWhite}>
              Try the demo first →
            </Link>
          </div>
        </div>
        <div className={styles.leftBgPattern} />
      </div>

      {/* Right panel */}
      <div className={styles.rightPanel}>
        <div className={styles.formContainer}>

          {/* Loading step */}
          {step === 'loading' && (
            <div className={styles.loadingStep}>
              <div className={styles.loadingSpinner} />
              <p>Setting up your Growly account…</p>
            </div>
          )}

          {/* Account step */}
          {step === 'account' && (
            <>
              <div className={styles.formHeader}>
                <h1 className={styles.formTitle}>Create your account</h1>
                <p className={styles.formSubtitle}>Free forever. No credit card needed.</p>
              </div>

              {/* Google sign in */}
              <button
                type="button"
                className={styles.googleBtn}
                onClick={() => {
                  window.location.href = '/api/auth/google';
                }}
              >
                <svg width="20" height="20" viewBox="0 0 48 48">
                  <path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.7 33.9 29.9 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 12.9 3 4 11.9 4 23s8.9 20 20 20c11 0 20-8 20-20 0-1.3-.2-2.7-.5-4z"/>
                  <path fill="#34A853" d="M6.3 14.7l7 5.1C15.1 16.5 19.2 14 24 14c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 16.3 3 9.7 7.9 6.3 14.7z"/>
                  <path fill="#FBBC05" d="M24 43c5.8 0 10.7-1.9 14.3-5.2l-6.6-5.5C29.9 34.1 27.1 35 24 35c-5.8 0-10.8-3.9-11.8-9.1l-7 5.4C8.9 38.6 15.9 43 24 43z"/>
                  <path fill="#EA4335" d="M44.5 20H24v8.5h11.8c-1 2.9-3.1 5.3-5.8 6.9l6.6 5.5C40.6 37.5 44.5 31.2 44.5 23c0-1-.1-2-.5-3z" opacity=".9"/>
                </svg>
                Continue with Google
              </button>

              <div className="divider">or</div>

              {errors.general && <div className="form-error" style={{ marginBottom: 12, textAlign: 'center' }}>{errors.general}</div>}

              <div className={styles.formFields}>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-name">Full name</label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    placeholder="Priya Nair"
                    value={form.name}
                    onChange={e => setField('name', e.target.value)}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-email">Email address</label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="priya@example.com"
                    value={form.email}
                    onChange={e => setField('email', e.target.value)}
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-phone">Mobile number</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      aria-label="Country code"
                      className="form-input"
                      style={{ width: 140, flexShrink: 0 }}
                      value={form.countryCode}
                      onChange={(e) => setField('countryCode', e.target.value)}
                    >
                      {SUPPORTED_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      id="reg-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      className={`form-input ${errors.phone ? 'error' : ''}`}
                      placeholder={form.countryCode === 'IN' ? '98765 43210' : 'Mobile number'}
                      value={form.phone}
                      onChange={(e) => {
                        const sanitized = e.target.value.replace(/[^0-9\s-]/g, '');
                        setField('phone', sanitized);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    {form.countryCode === 'IN'
                      ? `Format: ${formatIndianDisplay(form.phone || '9876543210')}`
                      : 'Enter valid national digits without country prefix.'}
                  </div>
                  {errors.phone && <span className="form-error">{errors.phone}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-pass">Password</label>
                  <div className={styles.passWrap}>
                    <input
                      id="reg-pass"
                      type={showPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      className={`form-input ${errors.password ? 'error' : ''}`}
                      placeholder="At least 8 characters"
                      value={form.password}
                      onChange={e => setField('password', e.target.value)}
                    />
                    <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(s => !s)} aria-label="Toggle password visibility">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <span className="form-error">{errors.password}</span>}
                </div>

                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    id="reg-adult"
                    checked={form.isAdult}
                    onChange={e => setField('isAdult', e.target.checked)}
                  />
                  <span className={styles.checkboxLabel}>
                    I confirm that I am 18 years old or older.
                  </span>
                </label>
                {errors.isAdult && <span className="form-error">{errors.isAdult}</span>}

                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    id="reg-terms"
                    checked={form.agreeTerms}
                    onChange={e => setField('agreeTerms', e.target.checked)}
                  />
                  <span className={styles.checkboxLabel}>
                    I agree to the{' '}
                    <Link href="/terms" className={styles.inlineLink}>Terms of Use</Link>
                    {' '}and{' '}
                    <Link href="/privacy" className={styles.inlineLink}>Privacy Policy</Link>.
                  </span>
                </label>
                {errors.agreeTerms && <span className="form-error">{errors.agreeTerms}</span>}

                <button className="btn btn-primary btn-full btn-lg" onClick={handleNext}>
                  Create account <ArrowRight size={18} />
                </button>
              </div>

              <p className={styles.switchLink}>
                Already have an account?{' '}
                <Link href={ROUTES.login} className={styles.inlineLink}>Sign in</Link>
              </p>
            </>
          )}

          {/* Intent step */}
          {step === 'intent' && (
            <>
              <div className={styles.formHeader}>
                <div className={styles.stepProgressWrap}>
                  <div className={styles.stepProgress}>
                    <div className={styles.stepProgressFill} style={{ width: '66%' }} />
                  </div>
                  <span className={styles.stepProgressLabel}>Step 2 of 3</span>
                </div>
                <h1 className={styles.formTitle}>What brings you to Growly?</h1>
                <p className={styles.formSubtitle}>This helps us personalise your first experience. You can always change this later.</p>
              </div>

              <div className={styles.intentGrid}>
                {intentOptions.map(opt => (
                  <button
                    key={opt.id}
                    className={`${styles.intentCard} ${form.intent === opt.id ? styles.intentSelected : ''}`}
                    onClick={() => setField('intent', opt.id)}
                  >
                    <span className={styles.intentEmoji}>{opt.emoji}</span>
                    <span className={styles.intentTitle}>{opt.title}</span>
                    <span className={styles.intentDesc}>{opt.desc}</span>
                    {form.intent === opt.id && (
                      <CheckCircle size={18} className={styles.intentCheck} />
                    )}
                  </button>
                ))}
              </div>

              <div className={styles.intentActions}>
                <button
                  className="btn btn-primary btn-full btn-lg"
                  onClick={() => handleSubmit(form.intent)}
                  disabled={loading}
                >
                  {form.intent ? 'Continue' : 'Skip for now'} <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}

          {/* Verification step */}
          {step === 'verify' && (
            <>
              <div className={styles.formHeader}>
                <div className={styles.stepProgressWrap}>
                  <div className={styles.stepProgress}>
                    <div className={styles.stepProgressFill} style={{ width: '100%' }} />
                  </div>
                  <span className={styles.stepProgressLabel}>Step 3 of 3</span>
                </div>
                <h1 className={styles.formTitle}>Verify your contact</h1>
                <p className={styles.formSubtitle}>
                  Verify your registered mobile number or email to mark your Growly account as verified.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${verifyChannel === 'sms' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => { setVerifyChannel('sms'); setVerifyError(''); setVerifyInfo(''); }}
                >
                  Mobile ({validateMobileNumber(form.phone, form.countryCode).formatted || form.phone})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${verifyChannel === 'email' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => { setVerifyChannel('email'); setVerifyError(''); setVerifyInfo(''); }}
                >
                  Email ({form.email})
                </button>
              </div>

              {verifyError && <div className="form-error" style={{ marginBottom: 12 }}>{verifyError}</div>}
              {verifyInfo && (
                <div style={{ padding: 10, borderRadius: 8, background: 'rgba(13,148,136,0.1)', color: '#0f766e', fontSize: 13, marginBottom: 12 }}>
                  <ShieldCheck size={14} style={{ display: 'inline', marginRight: 6 }} />
                  {verifyInfo}
                </div>
              )}

              <button
                type="button"
                className="btn btn-outline btn-full"
                style={{ marginBottom: 14 }}
                onClick={() => void handleSendVerifyOtp()}
                disabled={loading || verifyCooldown > 0}
              >
                {verifyCooldown > 0
                  ? `Resend code in ${verifyCooldown}s`
                  : verifySent
                    ? 'Resend verification code'
                    : `Send verification code via ${verifyChannel === 'sms' ? 'SMS' : 'Email'}`}
              </button>

              <form onSubmit={handleConfirmVerifyOtp} className={styles.formFields}>
                <div className="form-group">
                  <label className="form-label" htmlFor="verify-otp-input">6-digit verification code</label>
                  <input
                    id="verify-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-input"
                    placeholder="Enter 6-digit OTP"
                    value={verifyOtp}
                    onChange={(e) => setVerifyOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading || verifyOtp.length !== 6}>
                  Verify &amp; Continue <ArrowRight size={18} />
                </button>
              </form>

              <button
                type="button"
                className="btn btn-ghost btn-full btn-sm"
                style={{ marginTop: 10 }}
                onClick={() => router.push(ROUTES.onboarding)}
              >
                Verify later in Settings →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
