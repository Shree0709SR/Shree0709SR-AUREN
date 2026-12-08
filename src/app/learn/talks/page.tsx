'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Play, Calendar, Users, Clock, Radio, PlusCircle } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { mockWebinars } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const talkCategories = ['All', 'Web Dev', 'Design', 'Data Science', 'Business', 'Career', 'AI & ML', 'Demo'];

export default function TalksPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all');
  const liveNow = mockWebinars.filter(w => w.isLive);
  const upcoming = mockWebinars.filter(w => !w.isLive);

  return (
    <AuthGuard title="Sign in to access Live Talks" description="Discover live webinars, register for workshops, and host interactive sessions after signing in.">
      <AppShell>
      <div className={styles.page}>
        {/* Hero header */}
        <div className={styles.hero}>
          <div className={styles.heroInner}>
            <div className={styles.heroText}>
              <span className="badge badge-live" style={{ marginBottom: 12, display: 'inline-flex' }}>🔴 {liveNow.length} Live now</span>
              <h1 className={styles.heroTitle}>Hunar Talks</h1>
              <p className={styles.heroDesc}>Live webinars, workshops, and events — from experts across India.</p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link href="/learn/host?mode=webinar" className="btn btn-saffron">
                  <Radio size={16} /> Host a webinar
                </Link>
                <Link href="#upcoming" className="btn btn-outline" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)' }}>
                  Browse upcoming
                </Link>
              </div>
            </div>
            <div className={styles.heroStats}>
              {[
                { num: '5,400+', label: 'Events hosted' },
                { num: '2,40,000+', label: 'Registrations' },
                { num: '1,200+', label: 'Active hosts' },
              ].map(s => (
                <div key={s.label} className={styles.heroStat}>
                  <span className={styles.heroStatNum}>{s.num}</span>
                  <span className={styles.heroStatLabel}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.inner}>
          {/* Categories */}
          <div className={`${styles.categories} scroll-x`}>
            {talkCategories.map(cat => (
              <button
                key={cat}
                className={`chip chip-selectable ${activeCategory === cat ? 'selected' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Tabs */}
          <div className="tabs">
            {[
              { id: 'all', label: 'All Events' },
              { id: 'live', label: '🔴 Live Now' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'free', label: 'Free' },
              { id: 'paid', label: 'Paid' },
              { id: 'registered', label: 'My Registrations' },
            ].map(t => (
              <button key={t.id} className={`tab-item ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Live now section */}
          {liveNow.length > 0 && (activeTab === 'all' || activeTab === 'live') && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <span className="badge badge-live">🔴 LIVE</span> Happening now
                </h2>
              </div>
              <div className={styles.liveGrid}>
                {liveNow.map(w => (
                  <div key={w.id} className={`${styles.liveCard} card card-hoverable`}>
                    <div className={styles.liveCardBanner}>
                      <span className="badge badge-live">LIVE</span>
                      <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>{w.viewerCount} watching</span>
                    </div>
                    <div className={styles.liveCardBody}>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                        <span className="badge badge-primary">{w.category}</span>
                        <span className="badge badge-teal">Free</span>
                      </div>
                      <h3 className={styles.webinarTitle}>{w.title}</h3>
                      <div className={styles.webinarHost}>
                        <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>{w.host.initials}</div>
                        <span>{w.host.name}</span>
                        {w.host.isVerified && <span className="verified-badge">✓</span>}
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5, margin: '10px 0' }}>
                        {w.description.slice(0, 100)}…
                      </p>
                      <Link href={`${ROUTES.talks}/${w.id}`} className="btn btn-primary btn-full">
                        <Play size={15} /> Join now — Free
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming section */}
          {(activeTab === 'all' || activeTab === 'upcoming' || activeTab === 'free' || activeTab === 'paid' || activeTab === 'registered') && (
            <section id="upcoming" className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <Calendar size={18} style={{ color: 'var(--color-saffron)' }} /> Upcoming events
                </h2>
                <button className="btn btn-outline btn-sm">
                  <PlusCircle size={14} /> Host a webinar
                </button>
              </div>
              <div className={styles.webinarGrid}>
                {upcoming
                  .filter(w => {
                    if (activeTab === 'free') return w.price === 0;
                    if (activeTab === 'paid') return w.price > 0;
                    if (activeTab === 'registered') return w.isRegistered;
                    return true;
                  })
                  .map(w => (
                    <div key={w.id} className={`${styles.webinarCard} card card-hoverable`}>
                      <div className={styles.webinarCardMeta}>
                        <span className="badge badge-primary">{w.category}</span>
                        {w.price === 0 ? (
                          <span className="badge badge-teal">Free</span>
                        ) : (
                          <span className="badge badge-saffron">₹{w.price}</span>
                        )}
                        {w.isDemo && <span className="badge badge-neutral">Demo</span>}
                        {w.isRegistered && <span className="badge badge-teal">✓ Registered</span>}
                      </div>

                      <h3 className={styles.webinarTitle}>{w.title}</h3>

                      <div className={styles.webinarHost}>
                        <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>{w.host.initials}</div>
                        <span>{w.host.name}</span>
                        {w.host.isVerified && <span className="verified-badge">✓</span>}
                      </div>

                      <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5, margin: '10px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {w.description}
                      </p>

                      <div className={styles.webinarDetails}>
                        <div className={styles.webinarDetail}>
                          <Calendar size={13} /> {w.date}
                        </div>
                        <div className={styles.webinarDetail}>
                          <Clock size={13} /> {w.time} · {w.duration}
                        </div>
                        <div className={styles.webinarDetail}>
                          <Users size={13} /> {w.seatsLeft} of {w.seats} seats left
                        </div>
                      </div>

                      <div className={styles.webinarSeats}>
                        <div className="progress-bar">
                          <div
                            className="progress-fill progress-saffron"
                            style={{ width: `${100 - (w.seatsLeft / w.seats * 100)}%` }}
                          />
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          {Math.round(100 - (w.seatsLeft / w.seats * 100))}% filled
                        </span>
                      </div>

                      <Link
                        href={`${ROUTES.talks}/${w.id}`}
                        className={`btn btn-full ${w.isRegistered ? 'btn-teal' : w.price === 0 ? 'btn-primary' : 'btn-saffron'}`}
                        style={{ marginTop: 14 }}
                      >
                        {w.isRegistered ? '✓ Registered — Join room' : w.price === 0 ? 'Register for free' : `Register — ₹${w.price}`}
                      </Link>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </AppShell>
    </AuthGuard>
  );
}
