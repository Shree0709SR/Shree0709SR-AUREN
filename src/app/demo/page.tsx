'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, ArrowRight, CheckCircle, Users, Award } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage } from '@/lib/apiClient';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const demoModules = [
  { id: 'swap', emoji: '🔄', title: 'Growly Swap', desc: 'See how skill swapping works. Watch a match, request, and session in action.', steps: ['View your match', 'Send swap request', 'Join session room', 'Rate & earn credits'], color: 'primary' },
  { id: 'talks', emoji: '🎤', title: 'Hunar Talks', desc: 'Explore a live webinar in progress and register for an upcoming one.', steps: ['Browse live events', 'Join a live room', 'Register for upcoming', 'Host your own'], color: 'saffron' },
  { id: 'learn', emoji: '📚', title: 'Hunar Learn', desc: 'Preview a course, watch a free lesson, and track progress.', steps: ['Browse catalogue', 'Watch free lesson', 'Enroll in course', 'Track progress'], color: 'teal' },
  { id: 'work', emoji: '🏢', title: 'Growly Work', desc: 'See the Smart Agriculture workspace — tasks, chat, meetings, AI summary.', steps: ['View workspace', 'Explore Kanban board', 'Open project chat', 'Read AI summary'], color: 'primary' },
  { id: 'business', emoji: '📢', title: 'Growly Business', desc: 'Preview a live campaign with real analytics as an advertiser.', steps: ['Create campaign', 'Set targeting', 'Review & approve', 'View analytics'], color: 'saffron' },
];

const demoAccounts = [
  { role: 'student' as const, emoji: '🎓', name: 'Demo Student', desc: 'Arjun Sharma — CS student swapping Python for React', label: 'Student view' },
  { role: 'educator' as const, emoji: '🎤', name: 'Demo Educator', desc: 'Priya Nair — Full-stack educator with 32 swaps done', label: 'Educator view' },
  { role: 'company' as const, emoji: '🏢', name: 'Demo Company', desc: 'Rahul Mehta — Managing the AgriTech workspace', label: 'Company view' },
  { role: 'advertiser' as const, emoji: '📢', name: 'Demo Business', desc: 'Sunita Kapoor — Running EduTech ad campaigns', label: 'Business view' },
];

export default function DemoHubPage() {
  const { user, loginAsDemo } = useAuth();
  const router = useRouter();
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const handleDemoAccount = async (role: 'student' | 'educator' | 'company' | 'advertiser') => {
    setDemoError(null);
    setDemoLoading(role);
    try {
      await loginAsDemo(role);
      router.push(ROUTES.work);
    } catch (err) {
      setDemoError(errorMessage(err));
    } finally {
      setDemoLoading(null);
    }
  };

  const activeModule = demoModules.find(m => m.id === activeDemo);

  return (
    <div className={styles.page}>
      {/* Nav */}
      <nav className={styles.nav}>
        <Link href={user ? ROUTES.home : ROUTES.landing} className={styles.navLogo}>
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round"/>
            <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round"/>
            <circle cx="8" cy="18" r="2.5" fill="#3B3F9E"/>
            <circle cx="20" cy="10" r="2.5" fill="#F28C28"/>
          </svg>
          <span>Growly</span>
        </Link>
        <span className="badge badge-saffron">Demo Hub</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          {user && <Link href={ROUTES.home} className="btn btn-ghost btn-sm">← Back to Growly</Link>}
          <Link href={ROUTES.register} className="btn btn-primary btn-sm">Start for real →</Link>
        </div>
      </nav>

      {/* Hero */}
      <div className={styles.hero}>
        <span className="badge badge-neutral" style={{ marginBottom: 16, display: 'inline-flex' }}>🎯 Safe sandbox — no real data</span>
        <h1 className={styles.heroTitle}>Explore Growly — risk free</h1>
        <p className={styles.heroDesc}>
          Try every feature with real-looking data. Switch between perspectives. No account needed.
        </p>
      </div>

      <div className={styles.inner}>
        {/* Demo accounts */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Users size={20} style={{ color: 'var(--color-primary)' }} />
            Switch perspectives instantly
          </h2>
          <p className={styles.sectionDesc}>Log in as a demo account to see Growly from a different angle.</p>
          {demoError && (
            <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10, background: 'var(--color-red-subtle)', color: 'var(--color-red)', fontSize: 13 }}>
              {demoError}
            </div>
          )}
          <div className={styles.accountsGrid}>
            {demoAccounts.map(acc => (
              <button
                key={acc.role}
                className={`${styles.accountCard} card card-hoverable`}
                onClick={() => void handleDemoAccount(acc.role)}
                disabled={demoLoading !== null}
              >
                <div className={styles.accountEmoji}>{acc.emoji}</div>
                <div className={styles.accountLabel}>{acc.label}</div>
                <div className={styles.accountName}>{acc.name}</div>
                <div className={styles.accountDesc}>{acc.desc}</div>
                <div className="btn btn-outline btn-sm" style={{ marginTop: 14, width: '100%', pointerEvents: 'none' }}>
                  <Play size={13} /> {demoLoading === acc.role ? 'Signing in…' : 'Try this view'}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Guided tours */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Play size={20} style={{ color: 'var(--color-saffron)' }} />
            Guided module tours
          </h2>
          <p className={styles.sectionDesc}>Step-by-step walkthroughs of each module with sample data.</p>

          {!activeDemo ? (
            <div className={styles.modulesGrid}>
              {demoModules.map(m => (
                <div
                  key={m.id}
                  className={`${styles.moduleCard} card card-hoverable`}
                  onClick={() => { setActiveDemo(m.id); setActiveStep(0); }}
                >
                  <div className={`${styles.moduleEmoji} ${styles[`moduleColor_${m.color}`]}`}>{m.emoji}</div>
                  <h3 className={styles.moduleTitle}>{m.title}</h3>
                  <p className={styles.moduleDesc}>{m.desc}</p>
                  <div className={styles.moduleSteps}>
                    {m.steps.map((s, i) => (
                      <div key={i} className={styles.moduleStep}>
                        <span className={styles.moduleStepNum}>{i + 1}</span>
                        {s}
                      </div>
                    ))}
                  </div>
                  <div className="btn btn-primary btn-sm btn-full" style={{ marginTop: 14, pointerEvents: 'none' }}>
                    <Play size={13} /> Start tour
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`${styles.tourPanel} card animate-scaleIn`}>
              <div className={styles.tourHeader}>
                <div>
                  <span style={{ fontSize: '24px', marginRight: 10 }}>{activeModule?.emoji}</span>
                  <span style={{ fontWeight: 700, fontSize: '18px' }}>{activeModule?.title} — Guided Tour</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setActiveDemo(null)}>✕ Exit</button>
              </div>
              <div className={styles.tourSteps}>
                {activeModule?.steps.map((step, i) => (
                  <button
                    key={i}
                    className={`${styles.tourStep} ${i === activeStep ? styles.tourStepActive : ''} ${i < activeStep ? styles.tourStepDone : ''}`}
                    onClick={() => setActiveStep(i)}
                  >
                    <div className={styles.tourStepNum}>
                      {i < activeStep ? <CheckCircle size={18} /> : i + 1}
                    </div>
                    <span>{step}</span>
                  </button>
                ))}
              </div>
              <div className={styles.tourContent}>
                <div className={styles.tourContentInner}>
                  <div style={{ fontSize: '48px', marginBottom: 16 }}>{activeModule?.emoji}</div>
                  <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: 8, color: 'var(--color-text)' }}>
                    Step {activeStep + 1}: {activeModule?.steps[activeStep]}
                  </h3>
                  <p style={{ color: 'var(--color-text-secondary)', marginBottom: 24, maxWidth: 400 }}>
                    This is a demo walkthrough. In the real app, you&apos;d see live data here.
                    Click the links below to explore the actual page.
                  </p>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {activeStep < (activeModule?.steps.length ?? 0) - 1 && (
                      <button className="btn btn-primary" onClick={() => setActiveStep(s => s + 1)}>
                        Next step <ArrowRight size={16} />
                      </button>
                    )}
                    <Link href={
                      activeDemo === 'swap' ? ROUTES.skills :
                      activeDemo === 'talks' ? ROUTES.talks :
                      activeDemo === 'learn' ? ROUTES.courses :
                      activeDemo === 'work' ? ROUTES.work :
                      ROUTES.business
                    } className="btn btn-outline">
                      Open real page →
                    </Link>
                  </div>
                </div>
              </div>
              <div style={{ padding: '16px 20px', borderTop: '1px solid var(--color-border)', background: 'var(--color-bg-secondary)', borderRadius: '0 0 var(--radius-xl) var(--radius-xl)', textAlign: 'center' }}>
                <span className="badge badge-neutral" style={{ marginRight: 8 }}>Demo data</span>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>All content shown is sample data. Never mixes with real accounts.</span>
              </div>
            </div>
          )}
        </section>

        {/* CTA */}
        <section className={styles.ctaSection}>
          <div className={styles.ctaInner}>
            <Award size={32} style={{ color: 'var(--color-saffron)', margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 8, color: 'white' }}>Ready to start for real?</h2>
            <p style={{ color: 'rgba(255,255,255,0.75)', marginBottom: 24, maxWidth: 400 }}>
              Create your free account and start swapping skills, joining live events, and building your profile.
            </p>
            <Link href={ROUTES.register} className="btn btn-saffron btn-lg">
              Get started for free <ArrowRight size={18} />
            </Link>
            <div style={{ marginTop: 12, fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>
              No credit card · Free skill swaps · Free courses
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
