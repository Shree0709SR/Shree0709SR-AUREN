'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Zap, BookOpen, Briefcase, Star, Play,
  CheckCircle, TrendingUp, Award, Globe, ChevronRight, Shield, Video, Layers
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { platformStats } from '@/lib/mockData';
import Footer from '@/components/layout/Footer';
import { GuestGateModal } from '@/components/ui/GuestGateModal';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const features = [
  {
    icon: <Zap size={24} />,
    title: 'Growly Swap',
    desc: 'Exchange skills 1-on-1 with verified peers. Teach what you know, learn what you need — no expensive gatekeeping.',
    color: 'primary',
    badge: 'Skill Exchange',
  },
  {
    icon: <Play size={24} />,
    title: 'Hunar Talks',
    desc: 'Structured live webinars, interactive Q&A rooms, and guided workshops designed for practical mastery.',
    color: 'saffron',
    badge: 'Live Learning',
  },
  {
    icon: <BookOpen size={24} />,
    title: 'Hunar Learn',
    desc: 'Modular self-paced learning tracks with clear milestones, resource libraries, and progress certificates.',
    color: 'teal',
    badge: 'Structured Tracks',
  },
  {
    icon: <Briefcase size={24} />,
    title: 'Growly Work',
    desc: 'Collaborative team workspaces with projects, working stages, task assignments, deadlines, and meetings.',
    color: 'primary',
    badge: 'Team Workspaces',
  },
];

const publicTracks = [
  {
    badge: 'Skill Exchange',
    badgeClass: 'badge-primary',
    tag: '1-on-1 & Mutual',
    title: 'Peer-to-Peer Skill Swapping',
    desc: 'Set the skills you offer and want to learn, match with compatible peers after sign-in, and schedule structured practice sessions.',
    meta: 'Verified accounts · Availability matching',
    cta: 'Unlock Skill Exchange',
    action: 'explore skill exchange',
    icon: <Zap size={18} />,
  },
  {
    badge: 'Live Sessions',
    badgeClass: 'badge-saffron',
    tag: 'Interactive Rooms',
    title: 'Moderated Live Webinars & Workshops',
    desc: 'Join real-time audio/video workshops, Q&A discussions, and hands-on coding or design clinics inside authenticated rooms.',
    meta: 'Camera/mic controls · Screen sharing',
    cta: 'Access Live Sessions',
    action: 'browse live webinars and workshops',
    icon: <Video size={18} />,
  },
  {
    badge: 'Courses',
    badgeClass: 'badge-teal',
    tag: 'Self-Paced Tracks',
    title: 'Modular Learning Pathways',
    desc: 'Follow curated multi-module tracks across Web Engineering, AI & ML, Product Design, Cloud, and Career Readiness.',
    meta: 'Progress tracking · Certificates',
    cta: 'Explore Courses',
    action: 'explore structured courses',
    icon: <BookOpen size={18} />,
  },
  {
    badge: 'Workspaces',
    badgeClass: 'badge-primary',
    tag: 'Team Collaboration',
    title: 'Project Stages & Task Tracking',
    desc: 'Coordinate real engineering and campus capstone teams with project stages, dependencies, polls, and team meetings.',
    meta: 'Role permissions · Activity timeline',
    cta: 'Launch Workspace',
    action: 'create or join team workspaces',
    icon: <Layers size={18} />,
  },
];

const steps = [
  {
    num: '01',
    title: 'Create your Growly identity',
    desc: 'Register with verified mobile (+91) & email, upload your avatar, and showcase the skills you offer and want to learn.',
  },
  {
    num: '02',
    title: 'Opt in & connect',
    desc: 'Sign in to discover verified skill-swap partners, enroll in structured learning tracks, and build your network.',
  },
  {
    num: '03',
    title: 'Learn & build together',
    desc: 'Join moderated live rooms, track structured courses, and ship projects inside real team workspaces.',
  },
];

const audiences = [
  { emoji: '🎓', role: 'Students', desc: 'Learn from practitioners, join featured workshops, and build verified portfolios' },
  { emoji: '💼', role: 'Professionals', desc: 'Swap skills, share updates with your network, and mentor peers cleanly' },
  { emoji: '🎤', role: 'Educators', desc: 'Host curated webinars, publish structured courses, and manage registrations' },
  { emoji: '🏢', role: 'Companies', desc: 'Run private team workspaces with milestones, tasks, meetings, and role controls' },
  { emoji: '🚀', role: 'Builders & Freelancers', desc: 'Collaborate on live projects and grow your verified engineering or design presence' },
  { emoji: '📢', role: 'Organizations', desc: 'Sponsor educational cohorts, workshops, and recognized campus events' },
];

const testimonials = [
  {
    text: 'I swapped my React skills for ML system design in 3 sessions on Growly. Real mentorship without expensive gatekeeping.',
    author: 'Arjun S.',
    role: 'CS Student, IIT Delhi',
    rating: 5,
  },
  {
    text: 'Our structured webinar format brought serious engineering students straight into focused Q&A.',
    author: 'Priya N.',
    role: 'Full-Stack Educator',
    rating: 5,
  },
  {
    text: 'Growly Work keeps our capstone tasks, approvals, and team announcements organized in one workspace.',
    author: 'Rahul M.',
    role: 'Engineering Lead',
    rating: 5,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [gateAction, setGateAction] = useState<string | null>(null);

  useEffect(() => {
    if (user?.onboardingComplete) {
      router.replace(ROUTES.home);
    }
  }, [user, router]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveTestimonial((a) => (a + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleRestrictedPreview = (actionLabel: string, targetRoute: string) => {
    if (!user) {
      setGateAction(actionLabel);
      return;
    }
    router.push(targetRoute);
  };

  return (
    <div className={styles.page}>
      <GuestGateModal
        open={Boolean(gateAction)}
        actionLabel={gateAction || undefined}
        onClose={() => setGateAction(null)}
      />

      {/* Top Nav */}
      <nav className={styles.landingNav}>
        <div className={styles.navInner}>
          <div className={styles.navLogo}>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="8" cy="18" r="2.5" fill="#3B3F9E" />
              <circle cx="20" cy="10" r="2.5" fill="#F28C28" />
            </svg>
            <span>Growly</span>
          </div>
          <div className={styles.navLinks}>
            <a href="#featured" className={styles.navLinkItem}>Explore</a>
            <Link href={ROUTES.demo} className={styles.navLinkItem}>See a Demo</Link>
            <Link href={ROUTES.login} className={styles.navLinkItem}>Sign in</Link>
            <Link href={ROUTES.register} className="btn btn-primary btn-sm">Start for free</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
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
              Growly: the unified platform for
              <span className={styles.heroGradient}> skills, learning</span>
              <br />and{' '}
              <span className={styles.heroGradient2}>real collaboration</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Swap skills 1-on-1, learn through structured live sessions and courses, and collaborate inside private team workspaces — all under one verified account.
            </p>

            <div className={styles.heroCta}>
              <Link href={ROUTES.register} className={`btn btn-saffron btn-lg ${styles.heroPrimaryBtn}`}>
                Start for free <ArrowRight size={18} />
              </Link>
              <Link href={ROUTES.demo} className="btn btn-outline btn-lg">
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

          {/* Public Platform Preview Card (No Internal User Data) */}
          <div className={styles.heroVisual}>
            <div className={styles.heroCard}>
              <div className={styles.heroCardHeader}>
                <span className="badge badge-primary">★ UNIFIED PLATFORM</span>
                <span className="badge badge-teal">Privacy First</span>
              </div>
              <div style={{ padding: '16px 18px' }}>
                <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: 8, color: 'var(--color-text)' }}>
                  Everything You Need in One Verified Workspace
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.55, marginBottom: 14 }}>
                  Member profiles, skill-exchange requests, course enrollments, and team tasks stay strictly private until you sign in.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={() => handleRestrictedPreview('unlock Growly skills and learning', ROUTES.home)}
                >
                  Sign In to Explore →
                </button>
              </div>
            </div>

            <div className={styles.swapCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: 'var(--color-primary-subtle)',
                    color: 'var(--color-primary-text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  GS
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text)' }}>Opt-in Skill Exchange</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-teal-text)' }}>✓ Verified members only</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <span className="chip" style={{ fontSize: '11px' }}>Teaches Design</span>
                <span className="chip" style={{ fontSize: '11px' }}>Wants TypeScript</span>
              </div>
            </div>

            <div className={styles.creditCard}>
              <Award size={16} style={{ color: 'var(--color-saffron)', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text)' }}>Protected Member Data</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Authenticated access enforced</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>How Growly works</div>
          <h2 className={styles.sectionTitle}>One verified identity from discovery to teamwork</h2>
          <p className={styles.sectionDesc}>Explore how Growly works as a guest or try our interactive demo, then create a free account to collaborate securely.</p>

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

      {/* Features */}
      <section className={`${styles.section} ${styles.featureSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>What&apos;s inside Growly</div>
          <h2 className={styles.sectionTitle}>Everything connected around skills and real work</h2>
          <p className={styles.sectionDesc}>Stop juggling disconnected tools. Growly brings social discovery, skill exchange, learning, and project workspaces together.</p>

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
                <a href="#featured" className={styles.featureLink}>
                  See how it works <ChevronRight size={14} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Platform Capabilities Showcase (No Internal User Sessions or Private Records Exposed) */}
      <section id="featured" className={`${styles.section} ${styles.eventsSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.eventsHeader}>
            <div>
              <div className={styles.sectionLabel}>Platform Capabilities</div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Programs, Live Sessions &amp; Workspaces</h2>
            </div>
            <Link href={ROUTES.register} className="btn btn-outline">
              Join Growly Free <ArrowRight size={15} />
            </Link>
          </div>

          <div className={styles.eventsScroll}>
            {publicTracks.map((track) => (
              <div key={track.title} className={`${styles.eventCard} card card-hoverable`} style={{ display: 'flex', flexDirection: 'column' }}>
                <div className={styles.eventCardTop}>
                  <span className={`badge ${track.badgeClass}`}>{track.badge}</span>
                  <span className="chip">{track.tag}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--color-primary-text)' }}>
                  {track.icon}
                  <h4 className={styles.eventTitle} style={{ marginBottom: 0 }}>{track.title}</h4>
                </div>
                <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 12, lineHeight: 1.55, flex: 1 }}>
                  {track.desc}
                </p>
                <div className={styles.eventMeta} style={{ marginBottom: 12 }}>
                  <span>{track.meta}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-full"
                  onClick={() => handleRestrictedPreview(track.action, ROUTES.home)}
                >
                  {track.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audiences */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>Built for everyone</div>
          <h2 className={styles.sectionTitle}>Whoever you are, Growly adapts to you</h2>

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

      {/* Testimonials — Real skills. Real collaboration. (Preserved) */}
      <section className={`${styles.section} ${styles.testimonialSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionLabel}>Community voices</div>
          <h2 className={styles.sectionTitle}>Real skills. Real collaboration.</h2>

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
                <p className={styles.testimonialText}>&quot;{t.text}&quot;</p>
                <div className={styles.testimonialAuthor}>
                  <strong>{t.author}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Signals */}
      <section className={styles.trustSection}>
        <div className={styles.sectionInner}>
          <div className={styles.trustGrid}>
            <div className={styles.trustItem}>
              <Shield size={20} style={{ color: 'var(--color-teal)' }} />
              <span>DPDP Act 2023 compliant</span>
            </div>
            <div className={styles.trustItem}>
              <CheckCircle size={20} style={{ color: 'var(--color-teal)' }} />
              <span>Verified profiles &amp; moderated rooms</span>
            </div>
            <div className={styles.trustItem}>
              <Globe size={20} style={{ color: 'var(--color-teal)' }} />
              <span>India (+91) &amp; global support</span>
            </div>
            <div className={styles.trustItem}>
              <TrendingUp size={20} style={{ color: 'var(--color-teal)' }} />
              <span>Backend-enforced privacy controls</span>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaInner}>
          <div className={styles.ctaBg}>
            <div className={styles.ctaOrb1} />
            <div className={styles.ctaOrb2} />
          </div>
          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>Ready to grow with Growly?</h2>
            <p className={styles.ctaDesc}>
              Create your free Growly account to connect, exchange skills, attend live sessions, and collaborate with teams.
            </p>
            <div className={styles.ctaBtns}>
              <Link href={ROUTES.register} className="btn btn-saffron btn-lg">
                Start for free <ArrowRight size={18} />
              </Link>
              <Link href={ROUTES.demo} className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '2px solid rgba(255,255,255,0.3)' }}>
                <Play size={16} /> See a demo
              </Link>
            </div>
            <p className={styles.ctaNote}>
              🔒 Free account · 🎓 Curated courses &amp; talks · 🔄 Opt-in skill exchange
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
