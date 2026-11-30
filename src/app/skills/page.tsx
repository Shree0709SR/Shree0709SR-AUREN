'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Star, Zap, MessageSquare, UserPlus, MapPin, Clock, ChevronDown } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockUsers, skillCategories } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const levelOptions = ['All levels', 'Beginner', 'Intermediate', 'Expert'];
const methodOptions = ['Any method', 'Video call', 'Chat', 'In person'];
const exchangeOptions = ['Any type', 'Free', 'Paid', 'Swap'];

export default function SkillsPage() {
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [level, setLevel] = useState('All levels');
  const [method, setMethod] = useState('Any method');
  const [exchange, setExchange] = useState('Any type');
  const [activeSection, setActiveSection] = useState<'discover' | 'swaps' | 'sessions'>('discover');

  const filtered = mockUsers.filter(u => {
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) &&
        !u.teaches.some(s => s.toLowerCase().includes(search.toLowerCase()))) return false;
    if (selectedSkill && !u.teaches.includes(selectedSkill) && !u.wants.includes(selectedSkill)) return false;
    return true;
  });

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Page header */}
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderInner}>
            <div>
              <h1 className={styles.pageTitle}>Skills</h1>
              <p className={styles.pageSubtitle}>Find people to swap with, connect, and grow together</p>
            </div>
            <Link href={ROUTES.skillSwaps} className="btn btn-primary">
              <Zap size={16} /> My Swaps
            </Link>
          </div>

          {/* Section tabs */}
          <div className="tabs" style={{ marginTop: 20 }}>
            {[
              { id: 'discover', label: 'Discover People' },
              { id: 'swaps', label: 'Swap Hub' },
              { id: 'sessions', label: 'My Sessions' },
            ].map(tab => (
              <button
                key={tab.id}
                className={`tab-item ${activeSection === tab.id ? 'active' : ''}`}
                onClick={() => setActiveSection(tab.id as typeof activeSection)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          {activeSection === 'discover' && (
            <>
              {/* Search and filter bar */}
              <div className={styles.searchBar}>
                <div className={styles.searchWrap}>
                  <Search size={16} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                  <input
                    type="search"
                    placeholder="Search by name, skill or city…"
                    className={styles.searchInput}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <button
                  className={`btn btn-outline ${showFilters ? 'btn-primary' : ''}`}
                  onClick={() => setShowFilters(s => !s)}
                >
                  <Filter size={15} /> Filters {showFilters ? '▲' : '▼'}
                </button>
              </div>

              {/* Filters */}
              {showFilters && (
                <div className={`${styles.filters} card animate-fadeInDown`}>
                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Skill</label>
                    <div className={styles.filterChips}>
                      {skillCategories.flatMap(c => c.skills).slice(0, 15).map(s => (
                        <button
                          key={s}
                          className={`chip chip-selectable ${selectedSkill === s ? 'selected' : ''}`}
                          onClick={() => setSelectedSkill(selectedSkill === s ? '' : s)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.filterRow}>
                    {[
                      { label: 'Level', options: levelOptions, value: level, set: setLevel },
                      { label: 'Method', options: methodOptions, value: method, set: setMethod },
                      { label: 'Exchange type', options: exchangeOptions, value: exchange, set: setExchange },
                    ].map(f => (
                      <div key={f.label} className={styles.filterSelect}>
                        <label className={styles.filterLabel}>{f.label}</label>
                        <div className={styles.selectWrap}>
                          <select
                            className="form-input"
                            value={f.value}
                            onChange={e => f.set(e.target.value)}
                          >
                            {f.options.map(o => <option key={o}>{o}</option>)}
                          </select>
                          <ChevronDown size={14} className={styles.selectArrow} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Results header */}
              <div className={styles.resultsHeader}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
                  {filtered.length} {filtered.length === 1 ? 'person' : 'people'} found
                </span>
              </div>

              {/* User cards grid */}
              <div className={styles.usersGrid}>
                {filtered.map(u => (
                  <div key={u.id} className={`${styles.userCard} card card-hoverable`}>
                    <div className={styles.userCardTop}>
                      <div style={{ position: 'relative' }}>
                        <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '24px' }}>
                          {u.initials}
                        </div>
                        {u.online && <div className={styles.onlineDot} />}
                      </div>
                      {u.isVerified && (
                        <span className="badge badge-teal" style={{ position: 'absolute', top: 12, right: 12 }}>✓ Verified</span>
                      )}
                    </div>

                    <div className={styles.userCardBody}>
                      <div className={styles.userName}>{u.name}</div>
                      <div className={styles.userHeadline}>{u.headline}</div>
                      <div className={styles.userLocation}>
                        <MapPin size={12} /> {u.city}
                      </div>

                      {u.matchReason && (
                        <div className={styles.matchReason}>
                          <Zap size={12} style={{ color: 'var(--color-saffron)', flexShrink: 0 }} />
                          {u.matchReason}
                        </div>
                      )}

                      <div className={styles.skillsSection}>
                        <div className={styles.skillsSectionTitle}>Teaches</div>
                        <div className={styles.skillsList}>
                          {u.teaches.slice(0, 3).map(s => (
                            <span key={s} className="chip">{s}</span>
                          ))}
                        </div>
                      </div>
                      <div className={styles.skillsSection}>
                        <div className={styles.skillsSectionTitle}>Wants to learn</div>
                        <div className={styles.skillsList}>
                          {u.wants.slice(0, 2).map(s => (
                            <span key={s} className="chip" style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>{s}</span>
                          ))}
                        </div>
                      </div>

                      <div className={styles.userStats}>
                        <span>⭐ {u.rating} ({u.reviews})</span>
                        <span>·</span>
                        <span>{u.swapsDone} swaps</span>
                        <span>·</span>
                        <span>{u.level}</span>
                      </div>
                    </div>

                    <div className={styles.userCardActions}>
                      <Link href={ROUTES.skillSwaps} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                        <Zap size={14} /> Request Swap
                      </Link>
                      <Link href={ROUTES.messages} className="btn btn-outline btn-sm">
                        <MessageSquare size={14} />
                      </Link>
                      <button className="btn btn-outline btn-sm">
                        <UserPlus size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeSection === 'swaps' && (
            <div className={styles.swapHub}>
              {/* Swap hub tabs */}
              <div className="tabs" style={{ marginBottom: 24 }}>
                {['Suggested', 'Requests Received', 'Requests Sent', 'Upcoming', 'Completed'].map(t => (
                  <button key={t} className="tab-item">{t}</button>
                ))}
              </div>

              <div className={styles.swapCards}>
                {mockUsers.slice(0, 4).map(u => (
                  <div key={u.id} className={`${styles.swapCard} card`}>
                    <div className={styles.swapCardTop}>
                      <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '18px' }}>
                        {u.initials}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px' }}>{u.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{u.city}</div>
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <span className="badge badge-primary">{u.teaches[0]}</span>
                          <span style={{ color: 'var(--color-text-muted)', fontSize: '11px', display: 'flex', alignItems: 'center' }}>↔</span>
                          <span className="badge badge-saffron">{u.wants[0]}</span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.matchReasonBig}>
                      <Zap size={13} style={{ color: 'var(--color-saffron)' }} />
                      {u.matchReason}
                    </div>
                    <div className={styles.swapCardActions}>
                      <Link href={ROUTES.skillSwaps} className="btn btn-primary btn-sm" style={{ flex: 1 }}>Send Swap Request</Link>
                      <Link href={ROUTES.messages} className="btn btn-outline btn-sm">Message</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'sessions' && (
            <div className={styles.sessions}>
              <div className={styles.emptyState}>
                <div className={styles.emptyRangoli}>⬡ ⬡ ⬡</div>
                <Clock size={40} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                <h3>No sessions yet</h3>
                <p>Send your first swap request and book a video session!</p>
                <button className="btn btn-primary" onClick={() => setActiveSection('discover')}>
                  Find someone to swap with
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
