'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Zap, BookOpen, Users, Briefcase, Star, Play,
  CheckCircle, TrendingUp, Award, Globe, ChevronRight, Shield
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { mockWebinars, mockUsers, platformStats } from '@/lib/mockData';
import Footer from '@/components/layout/Footer';
import styles from './page.module.css';
import { ROUTES } from '@/lib/utils';

const features = [
  {
    icon: <Zap size={24} />,
    title: 'Hunar Swap',
    desc: 'Swap skills one-on-one. Teach Python, learn React — an hour for an hour. Earn swap credits every time you teach.',
    color: 'primary',
    badge: 'The core feature',
  },
  {
    icon: <Play size={24} />,
    title: 'Hunar Talks',
    desc: 'Join live webinars and events. Host your own to build an audience and earn from your expertise.',
    color: 'saffron',
    badge: 'Live now',
  },
  {
    icon: <BookOpen size={24} />,
    title: 'Hunar Learn',
    desc: 'Structured courses — recorded lessons, live sessions, and progress tracking. Free and paid.',
    color: 'teal',
    badge: '1,200+ courses',
  },
  {
    icon: <Briefcase size={24} />,
    title: 'Hunar Work',
    desc: 'Private workspaces for teams and companies. Tasks, chat, meetings, and AI-powered summaries.',
    color: 'primary',
    badge: 'For teams',
  },
];

const steps = [
  {
    num: '01',
    title: 'Tell us your skills',
    desc: 'Share what you can teach and what you want to learn. Takes 2 minutes.',
  },
  {
    num: '02',
    title: 'Get matched instantly',
    desc: 'Our AI finds people who match your skill swap, with a reason for every suggestion.',
  },
  {
    num: '03',
    title: 'Meet face to face',
    desc: 'Book a session and meet right here — no Zoom links, no extra apps needed.',
  },
];

const audiences = [
  { emoji: '🎓', role: 'Students', desc: 'Learn, find mentors, attend webinars, build a portfolio' },
  { emoji: '💼', role: 'Professionals', desc: 'Swap skills, mentor others, network, show your work' },
  { emoji: '🎤', role: 'Educators', desc: 'Host webinars, publish courses, build an audience' },
  { emoji: '🏢', role: 'Companies', desc: 'Private workspaces, tasks, meetings, announcements' },
  { emoji: '🚀', role: 'Freelancers', desc: 'Showcase skills, find collaborators, grow your brand' },
  { emoji: '📢', role: 'Businesses', desc: 'Reach skilled professionals with clearly labelled ads' },
];

const testimonials = [
  {
    text: "I swapped my React skills for ML knowledge in 3 sessions. Saved ₹30,000 in course fees. This is genius.",
    author: "Arjun S.",
    role: "CS Student, IIT Delhi",
    rating: 5,
  },
  {
    text: "My webinar got 400 registrations in 2 days. Hunar's audience is exactly who I wanted to reach.",
    author: "Priya N.",
    role: "Full-Stack Educator",
    rating: 5,
  },
  {
    text: "Our team runs three projects on Hunar Work. The AI summary saves us an hour in every meeting.",
    author: "Rahul M.",
    role: "Product Lead, AgriTech Innovations",
    rating: 5,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    if (user?.onboardingComplete) {
      router.replace(ROUTES.home);
    }
  }, [user, router]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveTestimonial(a => (a + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const liveWebinar = mockWebinars.find(w => w.isLive);

  return (
    <div className={styles.page}>
      {/* ── TOP NAV (landing-specific, light) ───────────────── */}
      <nav className={styles.landingNav}>
        <div className={styles.navInner}>
          <div className={styles.navLogo}>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="8" cy="18" r="2.5" fill="#3B3F9E"/>
              <circle cx="20" cy="10" r="2.5" fill="#F28C28"/>
            </svg>
            <span>Hunar</span>
          </div>
          <div className={styles.navLinks}>
            <Link href={ROUTES.demo} className={styles.navLinkItem}>Try Demo</Link>
            <Link href={ROUTES.login} className={styles.navLinkItem}>Sign in</Link>
            <Link href={ROUTES.register} className="btn btn-primary btn-sm">Get started free</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.heroBg}>
          <div className={styles.heroBgOrb1} />
          <div className={styles.heroBgOrb2} />
          <div className={styles.heroBgGrid} />
        </div>

        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <div className={styles.heroBadge}>
              <span className="badge badge-saffron">🇮🇳 Built for India</span>
              <span className={styles.heroBadgeSep}>·</span>
              <span className="badge badge-teal">✓ Free to start</span>
            </div>
            <h1 className={styles.heroTitle}>
              The one platform for
              <span className={styles.heroGradient}> skills, learning</span>
              <br />and{' '}
              <span className={styles.heroGradient2}>real collaboration</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Swap skills. Attend live talks. Take structured courses. Work in
              teams. All in one place — with a single account.
            </p>

            <div className={styles.heroCta}>
              <Link href={ROUTES.register} className={`btn btn-saffron btn-lg ${styles.heroPrimaryBtn}`}>
                Start for free <ArrowRight size={18} />
              </Link>
              <Link href={ROUTES.demo} className={`btn btn-outline btn-lg`}>
                <Play size={16} /> See a demo
              </Link>
            </div>

            <div className={styles.heroStats}>
              {Object.entries(platformStats).map(([key, val]) => (
                <div key={key} className={styles.heroStat}>
                  <span className={styles.heroStatNum}>{val}</span>
                  <span className={styles.heroStatLabel}>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live card preview */}
          <div className={styles.heroVisual}>
            <div className={styles.heroCard}>
              <div className={styles.heroCardHeader}>
                <span className="badge badge-live">🔴 LIVE NOW</span>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  {liveWebinar?.viewerCount} watching
                </span>
              </div>
              <div style={{ padding: '12px 16px' }}>
                <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: 8, color: 'var(--color-text)' }}>
                  {liveWebinar?.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontSize: 11, fontWeight: 700 }}>PN</div>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{liveWebinar?.host.name}</span>
                </div>
                <Link href={ROUTES.talks} className="btn btn-primary btn-sm btn-full">Join Free →</Link>
              </div>
            </div>

            {/* Swap match floating card */}
            <div className={styles.swapCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="avatar avatar-md" style={{ background: '#E8F5E9', color: '#388E3C', fontWeight: 700 }}>MK</div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>Meera K.</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-teal)' }}>✓ Perfect swap match</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <span className="chip" style={{ fontSize: '11px' }}>Teaches Figma</span>
                <span className="chip" style={{ fontSize: '11px' }}>Wants React</span>
              </div>
            </div>

            {/* Credit earned card */}
            <div className={styles.creditCard}>
              <Award size={16} style={{ color: 'var(--color-saffron)' }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700 }}>+1 Swap Credit earned!</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>1 hour taught → 1 hour to learn</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────── */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>How it works</div>
          <h2 className={styles.sectionTitle}>From sign-up to your first swap in 10 minutes</h2>
          <p className={styles.sectionDesc}>No long forms. No wasted time. We ask only what we need, when we need it.</p>

          <div className={styles.steps}>
            {steps.map((step, i) => (
              <div key={i} className={styles.step}>
                <div className={styles.stepNum}>{step.num}</div>
                {i < steps.length - 1 && <div className={styles.stepLine} />}
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section className={`${styles.section} ${styles.featureSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>What's inside</div>
          <h2 className={styles.sectionTitle}>Five apps in one platform</h2>
          <p className={styles.sectionDesc}>Stop juggling LinkedIn, Coursera, Zoom, Jira, and email. Hunar connects everything through your skills.</p>

          <div className={styles.features}>
            {features.map((f, i) => (
              <div key={i} className={`${styles.featureCard} card card-hoverable`}>
                <div className={`${styles.featureIcon} ${styles[`featureIcon_${f.color}`]}`}>
                  {f.icon}
                </div>
                <div className={styles.featureBadge}>
                  <span className={`badge badge-${f.color === 'teal' ? 'teal' : f.color === 'saffron' ? 'saffron' : 'primary'}`}>{f.badge}</span>
                </div>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureDesc}>{f.desc}</p>
                <Link href={ROUTES.skills} className={styles.featureLink}>
                  Explore <ChevronRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHO IT'S FOR ─────────────────────────────────────── */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>For everyone</div>
          <h2 className={styles.sectionTitle}>Whoever you are, Hunar is for you</h2>

          <div className={styles.audienceGrid}>
            {audiences.map((a, i) => (
              <div key={i} className={`${styles.audienceCard} card`}>
                <div className={styles.audienceEmoji}>{a.emoji}</div>
                <h3 className={styles.audienceRole}>{a.role}</h3>
                <p className={styles.audienceDesc}>{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LIVE EVENTS STRIP ───────────────────────────────── */}
      <section className={`${styles.section} ${styles.eventsSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.eventsHeader}>
            <div>
              <div className={styles.sectionLabel}>Happening now</div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Live and upcoming events</h2>
            </div>
            <Link href={ROUTES.talks} className="btn btn-outline">
              See all events <ArrowRight size={15} />
            </Link>
          </div>

          <div className={styles.eventsScroll}>
            {mockWebinars.map(w => (
              <div key={w.id} className={`${styles.eventCard} card card-hoverable`}>
                <div className={styles.eventCardTop}>
                  {w.isLive ? (
                    <span className="badge badge-live">🔴 LIVE</span>
                  ) : (
                    <span className="badge badge-primary">{w.date}</span>
                  )}
                  {w.price === 0 ? (
                    <span className="badge badge-teal">Free</span>
                  ) : (
                    <span className="badge badge-saffron">₹{w.price}</span>
                  )}
                  {w.isDemo && <span className="badge badge-neutral">Demo</span>}
                </div>
                <h4 className={styles.eventTitle}>{w.title}</h4>
                <div className={styles.eventHost}>
                  <div className="avatar avatar-xs" style={{ background: 'var(--color-primary)', color: 'white', fontSize: '9px', fontWeight: 700 }}>
                    {w.host.initials}
                  </div>
                  <span>{w.host.name}</span>
                </div>
                <div className={styles.eventMeta}>
                  <span>⏱ {w.duration}</span>
                  <span>· {w.isLive ? `${w.viewerCount} watching` : `${w.seatsLeft} seats left`}</span>
                </div>
                <Link
                  href={ROUTES.talks}
                  className={`btn btn-sm btn-full ${w.isLive ? 'btn-primary' : 'btn-outline'}`}
                  style={{ marginTop: 12 }}
                >
                  {w.isLive ? 'Join now' : (w.isRegistered ? 'Registered ✓' : 'Register')}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ─────────────────────────────────────── */}
      <section className={`${styles.section} ${styles.testimonialSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>What people say</div>
          <h2 className={styles.sectionTitle}>Real people. Real swaps.</h2>

          <div className={styles.testimonials}>
            {testimonials.map((t, i) => (
              <div
                key={i}
                className={`${styles.testimonial} card ${i === activeTestimonial ? styles.testimonialActive : ''}`}
                onClick={() => setActiveTestimonial(i)}
              >
                <div className="stars">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} size={14} fill="currentColor" />
                  ))}
                </div>
                <p className={styles.testimonialText}>"{t.text}"</p>
                <div className={styles.testimonialAuthor}>
                  <strong>{t.author}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST SIGNALS ────────────────────────────────────── */}
      <section className={styles.trustSection}>
        <div className={styles.sectionInner}>
          <div className={styles.trustGrid}>
            <div className={styles.trustItem}>
              <Shield size={20} style={{ color: 'var(--color-teal)' }} />
              <span>DPDP Act 2023 compliant</span>
            </div>
            <div className={styles.trustItem}>
              <CheckCircle size={20} style={{ color: 'var(--color-teal)' }} />
              <span>Verified educators & companies</span>
            </div>
            <div className={styles.trustItem}>
              <Globe size={20} style={{ color: 'var(--color-teal)' }} />
              <span>UPI · Cards · Net banking</span>
            </div>
            <div className={styles.trustItem}>
              <TrendingUp size={20} style={{ color: 'var(--color-teal)' }} />
              <span>Swap credits — fair by design</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────── */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaInner}>
          <div className={styles.ctaBg}>
            <div className={styles.ctaOrb1} />
            <div className={styles.ctaOrb2} />
          </div>
          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>Ready to share your Hunar?</h2>
            <p className={styles.ctaDesc}>
              Join 2,40,000+ learners, educators, and teams. Free to start. No credit card needed.
            </p>
            <div className={styles.ctaBtns}>
              <Link href={ROUTES.register} className={`btn btn-saffron btn-lg`}>
                Get started for free <ArrowRight size={18} />
              </Link>
              <Link href={ROUTES.demo} className={`btn btn-lg`} style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '2px solid rgba(255,255,255,0.3)' }}>
                <Play size={16} /> Try the demo first
              </Link>
            </div>
            <p className={styles.ctaNote}>
              🔒 No credit card · 🎓 Free courses · 🔄 Free skill swaps
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
