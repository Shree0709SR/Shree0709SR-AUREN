'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, Smartphone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage, extractErrorMessage } from '@/lib/apiClient';
import { getSafeRedirectPath, ROUTES } from '@/lib/utils';
import styles from '../auth.module.css';

type Mode = 'password' | 'otp';

export default function LoginPage() {
  const { login, loginAsDemo, refreshUser } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('password');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({ email: '', password: '' });
  const [nextPath, setNextPath] = useState(ROUTES.home);
  const setField = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(getSafeRedirectPath(params.get('next'), ROUTES.home));
    const err = params.get('error');
    if (err === 'google_not_configured') {
      setErrors({ general: 'Google login requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local.' });
    } else if (err) {
      setErrors({ general: 'Google sign-in could not be completed. Please try again.' });
    }
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.email) errs.email = 'Enter your email or mobile number.';
    if (mode === 'password' && !form.password) errs.password = 'Enter your password.';
    if (mode === 'otp' && otp.join('').length !== 6) errs.general = 'Enter the 6-digit OTP.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      if (mode === 'otp') {
        const res = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: form.email.trim(), otp: otp.join('') }),
        });
        const json = await res.json();
        if (!res.ok || json.success === false) {
          setErrors({ general: extractErrorMessage(json, 'Invalid or expired OTP.') });
          return;
        }
        await refreshUser();
        router.push(nextPath);
        return;
      }
      await login(form.email, form.password);
      router.push(nextPath);
    } catch (err) {
      setErrors({ general: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!form.email) { setErrors({ email: 'Enter your registered email or mobile number.' }); return; }
    if (otpCooldown > 0) return;
    setErrors({});
    setOtpInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: form.email }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setErrors({ general: extractErrorMessage(json, 'Could not send OTP.') });
        return;
      }
      setOtpSent(true);
      setOtpCooldown(Number(json.data?.cooldownSeconds ?? 60));
      setOtpInfo(extractErrorMessage(json.data?.message, 'OTP sent to your registered email or mobile.'));
    } catch (err) {
      setErrors({ general: extractErrorMessage(err, 'Network error while sending OTP.') });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (i: number, val: string) => {
    if (val.length > 1) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) {
      document.getElementById(`otp-${i + 1}`)?.focus();
    }
  };

  const handleDemoLogin = async (role: 'student' | 'educator' | 'company' | 'advertiser') => {
    setErrors({});
    setLoading(true);
    try {
      await loginAsDemo(role);
      router.push(nextPath);
    } catch (err) {
      setErrors({ general: errorMessage(err) });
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
          <h2 className={styles.leftTitle}>Welcome back.</h2>
          <p className={styles.leftSubtitle}>
            Continue learning, swapping skills, and building with your community.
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
          <div className={styles.formHeader}>
            <h1 className={styles.formTitle}>Sign in to Growly</h1>
            <p className={styles.formSubtitle}>Good to have you back.</p>
          </div>

          {/* Google */}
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

          {/* Mode switch */}
          <div className={styles.modeSwitch}>
            <button
              className={`${styles.modeBtn} ${mode === 'password' ? styles.modeBtnActive : ''}`}
              onClick={() => setMode('password')}
            >
              Password
            </button>
            <button
              className={`${styles.modeBtn} ${mode === 'otp' ? styles.modeBtnActive : ''}`}
              onClick={() => setMode('otp')}
            >
              <Smartphone size={14} /> OTP
            </button>
          </div>

          <form onSubmit={handleLogin} className={styles.formFields}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email or mobile number</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                placeholder="you@example.com or 9876543210"
                value={form.email}
                onChange={e => setField('email', e.target.value)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {mode === 'password' && (
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label" htmlFor="login-pass">Password</label>
                  <Link href="/auth/forgot-password" className={styles.forgotLink}>Forgot password?</Link>
                </div>
                <div className={styles.passWrap}>
                  <input
                    id="login-pass"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    className={`form-input ${errors.password ? 'error' : ''}`}
                    placeholder="Your password"
                    value={form.password}
                    onChange={e => setField('password', e.target.value)}
                  />
                  <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(s => !s)} aria-label="Toggle password">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>
            )}

            {mode === 'otp' && !otpSent && (
              <button type="button" className="btn btn-primary btn-full btn-lg" onClick={handleSendOtp}>
                Send OTP <ArrowRight size={18} />
              </button>
            )}

            {mode === 'otp' && otpSent && (
              <div className="form-group">
                <label className="form-label">Enter OTP sent to {form.email}</label>
                <div className={styles.otpInputs}>
                  {otp.map((val, i) => (
                    <input
                      key={i}
                      id={`otp-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className={styles.otpInput}
                      value={val}
                      onChange={e => handleOtpChange(i, e.target.value)}
                    />
                  ))}
                </div>
                {otpInfo && (
                  <div style={{ marginTop: 8, fontSize: '0.85rem', color: 'var(--brand-teal, #0d9488)', fontWeight: 500 }}>
                    {otpInfo}
                  </div>
                )}
                <button type="button" className={styles.resendLink} onClick={handleSendOtp} disabled={loading || otpCooldown > 0}>
                  {otpCooldown > 0 ? `Resend OTP (${otpCooldown}s)` : 'Resend OTP'}
                </button>
              </div>
            )}

            {errors.general && <div className="form-error" style={{ textAlign: 'center' }}>{errors.general}</div>}

            {(mode === 'password' || (mode === 'otp' && otpSent)) && (
              <button
                type="submit"
                className="btn btn-primary btn-full btn-lg"
                disabled={loading}
              >
                {loading ? (
                  <span className="animate-spin" style={{ display: 'inline-block', width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }} />
                ) : (
                  <>Sign in <ArrowRight size={18} /></>
                )}
              </button>
            )}

            <label className="form-checkbox" style={{ justifyContent: 'center' }}>
              <input type="checkbox" id="remember" />
              <span className="form-hint">Remember this device</span>
            </label>
          </form>

          {/* Demo accounts */}
          <div className={styles.demoSection}>
            <div className="divider">Try a demo account</div>
            <div className={styles.demoGrid}>
              {[
                { label: '🎓 Student', role: 'student' as const },
                { label: '🎤 Educator', role: 'educator' as const },
                { label: '🏢 Company', role: 'company' as const },
                { label: '📢 Business', role: 'advertiser' as const },
              ].map(d => (
                <button
                  key={d.role}
                  className={styles.demoAccount}
                  onClick={() => handleDemoLogin(d.role)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className={styles.switchLink}>
            New to Growly?{' '}
            <Link href={ROUTES.register} className={styles.inlineLink}>Create a free account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
