'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Zap, BookOpen, Briefcase, Star, Play,
  CheckCircle, TrendingUp, Award, Globe, ChevronRight, Shield, Heart, MessageCircle, Calendar, Users
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { platformStats } from '@/lib/mockData';
import Footer from '@/components/layout/Footer';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { GuestGateModal } from '@/components/ui/GuestGateModal';
import { formatDate } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const formatPrice = (p: number) => `₹${p.toLocaleString('en-IN')}`;

interface ShowcaseData {
  featuredEvents: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    topic: string;
    eventType: 'live_session' | 'webinar';
    isWorkshop: boolean;
    isFree: boolean;
    price: number;
    coverImage?: string;
    organizerName: string;
    organization?: string;
    startsAt: string;
    registrationCount: number;
    isDemo: boolean;
  }>;
  featuredCourses: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    level: string;
    estimatedDuration: string;
    thumbnailUrl?: string;
    isFree: boolean;
    price: number;
    instructorId: string;
    instructorName: string;
    organization?: string;
    enrollmentCount: number;
    rating: number;
    isDemo: boolean;
  }>;
  publicPosts: Array<{
    id: string;
    author: { id: string; name: string; headline?: string; avatar?: string; isVerified?: boolean; isDemo?: boolean };
    content: string;
    category: string;
    likeCount: number;
    commentCount: number;
    isDemo: boolean;
    createdAt: string;
  }>;
  featuredProfessionals: Array<{
    id: string;
    name: string;
    headline: string;
    city?: string;
    avatar?: string;
    skillsOffered: string[];
    isDemo: boolean;
  }>;
}

const features = [
  {
    icon: <Zap size={24} />,
    title: 'Growly Swap',
    desc: 'Swap verified skills 1-on-1. Teach Python, learn React — earn swap credits every time you mentor.',
    color: 'primary',
    badge: 'Skill Exchange',
  },
  {
    icon: <Play size={24} />,
    title: 'Hunar Talks',
    desc: 'Discover featured webinars and live sessions led by recognized hosts and domain practitioners.',
    color: 'saffron',
    badge: 'Featured Live',
  },
  {
    icon: <BookOpen size={24} />,
    title: 'Hunar Learn',
    desc: 'Structured free and paid courses with clear modules, outcomes, and progress tracking.',
    color: 'teal',
    badge: 'Structured Tracks',
  },
  {
    icon: <Briefcase size={24} />,
    title: 'Growly Work',
    desc: 'Collaborative team workspaces with projects, milestones, tasks, polls, announcements, and meetings.',
    color: 'primary',
    badge: 'For Teams',
  },
];

const steps = [
  {
    num: '01',
    title: 'Create your Growly identity',
    desc: 'Register with verified mobile (+91) & email, upload your avatar, and showcase your real skills.',
  },
  {
    num: '02',
    title: 'Opt in & connect',
    desc: 'Explore featured learning events, connect with vetted professionals, or opt into 1-on-1 skill swaps.',
  },
  {
    num: '03',
    title: 'Learn & build together',
    desc: 'Join moderated live rooms, track structured courses, and ship projects inside team workspaces.',
  },
];

const audiences = [
  { emoji: '🎓', role: 'Students', desc: 'Learn from practitioners, join featured workshops, and build verified portfolios' },
  { emoji: '💼', role: 'Professionals', desc: 'Swap skills, share public updates, network by expertise, and mentor peers' },
  { emoji: '🎤', role: 'Educators', desc: 'Host curated webinars, publish structured courses, and manage registrations' },
  { emoji: '🏢', role: 'Companies', desc: 'Run private team workspaces with milestones, tasks, meetings, and role controls' },
  { emoji: '🚀', role: 'Builders & Freelancers', desc: 'Collaborate on live projects and grow your public engineering or design presence' },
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
    text: 'Our featured Hunar Talks webinar brought serious engineering students straight into structured Q&A.',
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
  const [showcase, setShowcase] = useState<ShowcaseData | null>(null);
  const [gateAction, setGateAction] = useState<string | null>(null);

  useEffect(() => {
    if (user?.onboardingComplete) {
      router.replace(ROUTES.home);
    }
  }, [user, router]);

  useEffect(() => {
    fetch('/api/public/showcase')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && json.data) {
          setShowcase(json.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveTestimonial((a) => (a + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const requireGuestSignup = (actionLabel: string) => {
    if (!user) {
      setGateAction(actionLabel);
      return true;
    }
    return false;
  };

  const leadEvent = showcase?.featuredEvents[0];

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
              Swap skills 1-on-1, discover featured talks and structured courses, and build inside real team workspaces — all under one verified account.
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

          {/* Featured Event Preview Card */}
          <div className={styles.heroVisual}>
            <div className={styles.heroCard}>
              <div className={styles.heroCardHeader}>
                <span className="badge badge-primary">★ FEATURED TALK</span>
                {leadEvent?.isDemo && <DemoBadge show />}
              </div>
              <div style={{ padding: '12px 16px' }}>
                <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: 8, color: 'var(--color-text)' }}>
                  {leadEvent?.title || 'Featured Webinars & Live Sessions on Growly'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <UserAvatar name={leadEvent?.organizerName || 'Growly Host'} size={28} linkToProfile={false} />
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                    {leadEvent ? `${leadEvent.organizerName} · ${leadEvent.registrationCount} registered` : 'Curated by verified hosts'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={() => {
                    if (!requireGuestSignup('register for featured events')) {
                      router.push(leadEvent ? `/learn/talks/${leadEvent.id}` : ROUTES.learn);
                    }
                  }}
                >
                  Register / Explore →
                </button>
              </div>
            </div>

            <div className={styles.swapCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserAvatar name="Skill Exchange" size={34} linkToProfile={false} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>Opt-in Skill Exchange</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-teal)' }}>✓ Verified skill profiles only</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <span className="chip" style={{ fontSize: '11px' }}>Teaches Design</span>
                <span className="chip" style={{ fontSize: '11px' }}>Wants TypeScript</span>
              </div>
            </div>

            <div className={styles.creditCard}>
              <Award size={16} style={{ color: 'var(--color-saffron)' }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700 }}>Safe Guest Exploration</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Browse curated public highlights first</div>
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
          <p className={styles.sectionDesc}>Explore curated public highlights as a guest, then unlock full collaboration with a free account.</p>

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
                  Browse highlights <ChevronRight size={14} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured & Popular Public Showcase (Real DB, Admin/Moderator Featured Only) */}
      <section id="featured" className={`${styles.section} ${styles.eventsSection}`}>
        <div className={styles.sectionInner}>
          <div className={styles.eventsHeader}>
            <div>
              <div className={styles.sectionLabel}>Featured &amp; Popular</div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Featured Webinars &amp; Courses</h2>
            </div>
            <Link href={ROUTES.register} className="btn btn-outline">
              Join Growly Free <ArrowRight size={15} />
            </Link>
          </div>

          <div className={styles.eventsScroll}>
            {(showcase?.featuredEvents ?? []).length === 0 ? (
              <div className="card" style={{ padding: 24, gridColumn: '1 / -1' }}>
                Featured public events curated by Growly moderators will appear here.
              </div>
            ) : (
              showcase!.featuredEvents.map((ev) => (
                <div key={ev.id} className={`${styles.eventCard} card card-hoverable`}>
                  <div className={styles.eventCardTop}>
                    <span className="badge badge-primary">{ev.isWorkshop ? 'Workshop' : 'Featured Webinar'}</span>
                    <span className="badge badge-teal">{ev.isFree ? 'Free' : formatPrice(ev.price)}</span>
                    <DemoBadge show={ev.isDemo} />
                  </div>
                  <h4 className={styles.eventTitle}>{ev.title}</h4>
                  <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginBottom: 10, lineHeight: 1.45 }}>
                    {ev.description.slice(0, 110)}{ev.description.length > 110 ? '…' : ''}
                  </p>
                  <div className={styles.eventHost}>
                    <UserAvatar name={ev.organizerName} size={24} linkToProfile={false} />
                    <span>{ev.organizerName}{ev.organization ? ` · ${ev.organization}` : ''}</span>
                  </div>
                  <div className={styles.eventMeta}>
                    <span><Calendar size={11} /> {formatDate(ev.startsAt)}</span>
                    <span>· <Users size={11} /> {ev.registrationCount} registered</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-full"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      if (!requireGuestSignup('register for webinars or workshops')) {
                        router.push(`/learn/talks/${ev.id}`);
                      }
                    }}
                  >
                    Register to Attend
                  </button>
                </div>
              ))
            )}

            {(showcase?.featuredCourses ?? []).map((c) => (
              <div key={c.id} className={`${styles.eventCard} card card-hoverable`}>
                <div className={styles.eventCardTop}>
                  <span className="badge badge-teal">Featured Course</span>
                  <span className="chip">{c.level}</span>
                  <DemoBadge show={c.isDemo} />
                </div>
                <h4 className={styles.eventTitle}>{c.title}</h4>
                <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', marginBottom: 10, lineHeight: 1.45 }}>
                  {c.description.slice(0, 110)}{c.description.length > 110 ? '…' : ''}
                </p>
                <div className={styles.eventHost}>
                  <UserAvatar userId={c.instructorId} name={c.instructorName} size={24} />
                  <span>{c.instructorName} · {c.estimatedDuration}</span>
                </div>
                <div className={styles.eventMeta}>
                  <span>{c.isFree ? 'Free Track' : formatPrice(c.price)}</span>
                  <span>· {c.enrollmentCount} learners</span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-full"
                  style={{ marginTop: 12 }}
                  onClick={() => {
                    if (!requireGuestSignup('enroll in courses')) {
                      router.push(`/learn/courses/${c.id}`);
                    }
                  }}
                >
                  Enroll in Course
                </button>
              </div>
            ))}
          </div>

          {/* Public Professionals & Approved Public Posts */}
          {(showcase?.featuredProfessionals?.length || showcase?.publicPosts?.length) ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20, marginTop: 36 }}>
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Recognized Professionals &amp; Mentors</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(showcase?.featuredProfessionals ?? []).slice(0, 4).map((p) => (
                    <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <UserAvatar userId={p.id} name={p.name} avatar={p.avatar} size={38} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Link href={ROUTES.profile(p.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{p.name}</Link>
                            <DemoBadge show={p.isDemo} />
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.headline}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          if (!requireGuestSignup('follow or connect with professionals')) {
                            router.push(ROUTES.profile(p.id));
                          }
                        }}
                      >
                        Connect
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Public Community Highlights</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(showcase?.publicPosts ?? []).slice(0, 3).map((post) => (
                    <div key={post.id} style={{ paddingBottom: 12, borderBottom: '1px solid var(--color-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <UserAvatar userId={post.author.id} name={post.author.name} avatar={post.author.avatar} size={28} />
                        <Link href={ROUTES.profile(post.author.id)} style={{ fontWeight: 700, fontSize: 13, color: 'inherit', textDecoration: 'none' }}>
                          {post.author.name}
                        </Link>
                        <DemoBadge show={Boolean(post.isDemo || post.author.isDemo)} />
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: '0 0 8px', lineHeight: 1.45 }}>
                        {post.content.slice(0, 140)}{post.content.length > 140 ? '…' : ''}
                      </p>
                      <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--color-text-muted)' }}>
                        <button
                          type="button"
                          onClick={() => requireGuestSignup('like posts')}
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, color: 'inherit' }}
                        >
                          <Heart size={13} /> {post.likeCount}
                        </button>
                        <button
                          type="button"
                          onClick={() => requireGuestSignup('comment on posts')}
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, color: 'inherit' }}
                        >
                          <MessageCircle size={13} /> {post.commentCount}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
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

      {/* Testimonials */}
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
              🔒 Free account · 🎓 Featured courses &amp; talks · 🔄 Opt-in skill exchange
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
