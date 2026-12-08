'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Zap, Clock, CheckCircle, XCircle, Calendar, Video, MessageSquare,
  Star, ChevronRight, Plus, ArrowRight, Award, Search
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { mockUsers } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import SwapRequestModal from '@/components/skills/SwapRequestModal';
import styles from './page.module.css';

type TabType = 'suggested' | 'incoming' | 'sent' | 'upcoming' | 'completed';

const suggestedSwaps = [
  { user: mockUsers[0], iTeach: 'React', theyTeach: 'Machine Learning', matchScore: 98, reason: 'You both want to learn each other\'s skills and are free on weekends.' },
  { user: mockUsers[1], iTeach: 'TypeScript', theyTeach: 'Figma', matchScore: 94, reason: 'Your skill levels are complementary and you are both in Bangalore.' },
  { user: mockUsers[2], iTeach: 'Node.js', theyTeach: 'Python', matchScore: 91, reason: 'Meera teaches Python ML which you listed as a learning goal.' },
  { user: mockUsers[3], iTeach: 'Next.js', theyTeach: 'AWS', matchScore: 87, reason: 'High activity match — both active this week.' },
];

const incomingRequests = [
  { id: 'r1', from: mockUsers[1], iTeach: 'React', theyTeach: 'Figma', date: 'Sat, Dec 7', time: '3:00 PM', duration: 60, method: 'video', message: "Hi! I'd love to swap Figma for your React expertise. I've been teaching Figma for 2 years.", sentAt: '2 hours ago', status: 'pending' },
  { id: 'r2', from: mockUsers[3], iTeach: 'TypeScript', theyTeach: 'AWS', date: 'Sun, Dec 8', time: '5:00 PM', duration: 60, method: 'video', message: 'AWS for TypeScript sounds perfect. Let me know if the time works!', sentAt: '5 hours ago', status: 'pending' },
];

const sentRequests = [
  { id: 's1', to: mockUsers[2], iTeach: 'Node.js', theyTeach: 'Python', date: 'Fri, Dec 6', time: '6:00 PM', duration: 60, method: 'video', sentAt: '1 day ago', status: 'pending' },
  { id: 's2', to: mockUsers[0], iTeach: 'React', theyTeach: 'ML', date: 'Mon, Dec 9', time: '8:00 PM', duration: 90, method: 'chat', sentAt: '2 days ago', status: 'declined' },
];

const upcomingSessions = [
  { id: 'u1', partner: mockUsers[1], iTeach: 'React', theyTeach: 'Figma', date: 'Sat, Dec 7', time: '3:00 PM', duration: 60, method: 'video', sessionId: 'sess-001' },
  { id: 'u2', partner: mockUsers[3], iTeach: 'TypeScript', theyTeach: 'AWS', date: 'Sun, Dec 8', time: '5:00 PM', duration: 60, method: 'video', sessionId: 'sess-002' },
];

const completedSessions = [
  { id: 'c1', partner: mockUsers[2], iTeach: 'React', theyTeach: 'Python', date: 'Nov 30', duration: 60, rating: 5, review: 'Amazing session! Meera explained ML basics perfectly.' },
  { id: 'c2', partner: mockUsers[0], iTeach: 'Node.js', theyTeach: 'React', date: 'Nov 24', duration: 90, rating: 5, review: 'Priya is an excellent teacher. Very structured.' },
  { id: 'c3', partner: mockUsers[3], iTeach: 'TypeScript', theyTeach: 'AWS', date: 'Nov 18', duration: 60, rating: 4, review: 'Good session on EC2 and S3 fundamentals.' },
];

function MatchCard({ swap, onRequest }: { swap: typeof suggestedSwaps[0]; onRequest: (u: typeof mockUsers[0]) => void }) {
  return (
    <div className={`${styles.matchCard} card card-hoverable`}>
      <div className={styles.matchScore}>
        <Zap size={12} />
        {swap.matchScore}%
      </div>
      <div className={styles.matchBody}>
        <Link href={ROUTES.profile(swap.user.id)} className={styles.matchUser}>
          <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>
            {swap.user.initials}
          </div>
          <div>
            <div className={styles.matchName}>{swap.user.name}</div>
            <div className={styles.matchHeadline}>{swap.user.headline}</div>
          </div>
        </Link>
        <div className={styles.matchExchange}>
          <div className={styles.matchSkillChip} style={{ background: 'var(--color-primary-subtle)', color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}>
            I teach: <strong>{swap.iTeach}</strong>
          </div>
          <Zap size={16} style={{ color: 'var(--color-saffron)', flexShrink: 0 }} />
          <div className={styles.matchSkillChip} style={{ background: 'var(--color-saffron-subtle)', color: 'var(--color-saffron-dark)', borderColor: 'var(--color-saffron)' }}>
            They teach: <strong>{swap.theyTeach}</strong>
          </div>
        </div>
        <div className={styles.matchReason}>✦ {swap.reason}</div>
        <div className={styles.matchActions}>
          <button className="btn btn-saffron btn-sm" onClick={() => onRequest(swap.user)}>
            <Zap size={13} /> Request swap
          </button>
          <Link href={ROUTES.profile(swap.user.id)} className="btn btn-ghost btn-sm">
            View profile <ChevronRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SwapsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('suggested');
  const [swapTarget, setSwapTarget] = useState<typeof mockUsers[0] | null>(null);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [declined, setDeclined] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const incomingPending = incomingRequests.filter(r => !accepted.includes(r.id) && !declined.includes(r.id));
  const incomingBadge = incomingPending.length;

  const tabs: { id: TabType; label: string; badge?: number }[] = [
    { id: 'suggested', label: '✦ AI Suggested' },
    { id: 'incoming', label: 'Incoming', badge: incomingBadge > 0 ? incomingBadge : undefined },
    { id: 'sent', label: 'Sent' },
    { id: 'upcoming', label: 'Upcoming', badge: upcomingSessions.length },
    { id: 'completed', label: 'Completed' },
  ];

  return (
    <AuthGuard title="Sign in to access Swap Hub" description="View AI swap matches, manage incoming skill-exchange requests, and schedule 1-on-1 sessions after signing in.">
      <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <h1 className={styles.pageTitle}>Swap Hub</h1>
              <p className={styles.pageSub}>Manage all your skill swap requests and sessions</p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className={styles.creditsWidget}>
                <Zap size={16} style={{ color: 'var(--color-saffron)' }} />
                <span>8 credits</span>
              </div>
              <Link href={ROUTES.skills} className="btn btn-primary btn-sm">
                <Plus size={14} /> Find swap partner
              </Link>
            </div>
          </div>

          <div className="tabs" style={{ marginTop: 20 }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
                {tab.badge ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-red)', color: 'white', borderRadius: '999px', fontSize: '10px', fontWeight: 700, padding: '1px 6px', marginLeft: 5 }}>
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          {/* AI Suggested */}
          {activeTab === 'suggested' && (
            <div>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>AI-matched partners for you</h2>
                  <p className={styles.sectionSub}>Based on your skills, learning goals, city and availability</p>
                </div>
                <div className={styles.searchBar}>
                  <Search size={15} style={{ color: 'var(--color-text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search by skill or name…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '14px', flex: 1, fontFamily: 'var(--font-sans)', color: 'var(--color-text)' }}
                  />
                </div>
              </div>
              <div className={styles.matchGrid}>
                {suggestedSwaps
                  .filter(s => !searchQuery || s.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.iTeach.toLowerCase().includes(searchQuery.toLowerCase()) || s.theyTeach.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(swap => (
                    <MatchCard key={swap.user.id} swap={swap} onRequest={u => setSwapTarget(u)} />
                  ))}
              </div>
            </div>
          )}

          {/* Incoming requests */}
          {activeTab === 'incoming' && (
            <div>
              <h2 className={styles.sectionTitle}>Swap requests from others</h2>
              {incomingPending.length === 0 ? (
                <div className={styles.empty}>
                  <Zap size={40} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                  <p>No pending swap requests</p>
                </div>
              ) : (
                <div className={styles.requestList}>
                  {incomingPending.map(req => (
                    <div key={req.id} className={`${styles.requestCard} card`}>
                      <div className={styles.requestHeader}>
                        <Link href={ROUTES.profile(req.from.id)} className={styles.requestUser}>
                          <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>{req.from.initials}</div>
                          <div>
                            <div className={styles.requestName}>{req.from.name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{req.from.city} · Sent {req.sentAt}</div>
                          </div>
                        </Link>
                        <span className="badge badge-saffron">New</span>
                      </div>

                      <div className={styles.requestExchange}>
                        <div className={styles.exChip} style={{ background: 'var(--color-primary-subtle)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>
                          🎓 They teach: <strong>{req.theyTeach}</strong>
                        </div>
                        <ArrowRight size={16} style={{ color: 'var(--color-saffron)' }} />
                        <div className={styles.exChip} style={{ background: 'var(--color-saffron-subtle)', borderColor: 'var(--color-saffron)', color: 'var(--color-saffron-dark)' }}>
                          📢 You teach: <strong>{req.iTeach}</strong>
                        </div>
                      </div>

                      <div className={styles.requestMeta}>
                        <span><Calendar size={13} /> {req.date}</span>
                        <span><Clock size={13} /> {req.time} · {req.duration} min</span>
                        <span>{req.method === 'video' ? <Video size={13} /> : <MessageSquare size={13} />} {req.method === 'video' ? 'Video call' : 'Chat session'}</span>
                      </div>

                      {req.message && (
                        <div className={styles.requestMessage}>&quot;{req.message}&quot;</div>
                      )}

                      <div className={styles.requestActions}>
                        <button
                          className="btn btn-primary"
                          onClick={() => setAccepted(a => [...a, req.id])}
                        >
                          <CheckCircle size={15} /> Accept swap
                        </button>
                        <button
                          className="btn btn-outline"
                          onClick={() => setDeclined(d => [...d, req.id])}
                        >
                          <XCircle size={15} /> Decline
                        </button>
                        <Link href={ROUTES.messages} className="btn btn-ghost btn-sm">
                          <MessageSquare size={14} /> Message
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Accepted/declined history */}
              {(accepted.length > 0 || declined.length > 0) && (
                <div style={{ marginTop: 24 }}>
                  <h3 style={{ fontWeight: 700, fontSize: '14px', color: 'var(--color-text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Already handled</h3>
                  {incomingRequests.filter(r => accepted.includes(r.id) || declined.includes(r.id)).map(req => (
                    <div key={req.id} className={`${styles.requestCard} card`} style={{ opacity: 0.7 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px' }}>{req.from.name} — {req.theyTeach} ↔ {req.iTeach}</span>
                        <span className={`badge ${accepted.includes(req.id) ? 'badge-teal' : 'badge-red'}`}>
                          {accepted.includes(req.id) ? '✓ Accepted' : '✕ Declined'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sent requests */}
          {activeTab === 'sent' && (
            <div>
              <h2 className={styles.sectionTitle}>Swap requests you sent</h2>
              <div className={styles.requestList}>
                {sentRequests.map(req => (
                  <div key={req.id} className={`${styles.requestCard} card`}>
                    <div className={styles.requestHeader}>
                      <Link href={ROUTES.profile(req.to.id)} className={styles.requestUser}>
                        <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>{req.to.initials}</div>
                        <div>
                          <div className={styles.requestName}>To: {req.to.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Sent {req.sentAt}</div>
                        </div>
                      </Link>
                      <span className={`badge ${req.status === 'pending' ? 'badge-saffron' : req.status === 'declined' ? 'badge-red' : 'badge-teal'}`}>
                        {req.status === 'pending' ? '⏳ Pending' : req.status === 'declined' ? '✕ Declined' : '✓ Accepted'}
                      </span>
                    </div>
                    <div className={styles.requestExchange}>
                      <div className={styles.exChip} style={{ background: 'var(--color-primary-subtle)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>
                        You teach: <strong>{req.iTeach}</strong>
                      </div>
                      <ArrowRight size={16} style={{ color: 'var(--color-saffron)' }} />
                      <div className={styles.exChip} style={{ background: 'var(--color-saffron-subtle)', borderColor: 'var(--color-saffron)', color: 'var(--color-saffron-dark)' }}>
                        They teach: <strong>{req.theyTeach}</strong>
                      </div>
                    </div>
                    <div className={styles.requestMeta}>
                      <span><Calendar size={13} /> {req.date}</span>
                      <span><Clock size={13} /> {req.time} · {req.duration} min</span>
                      <span>{req.method === 'video' ? <Video size={13} /> : <MessageSquare size={13} />} {req.method === 'video' ? 'Video call' : 'Chat'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming sessions */}
          {activeTab === 'upcoming' && (
            <div>
              <h2 className={styles.sectionTitle}>Confirmed upcoming sessions</h2>
              <div className={styles.upcomingList}>
                {upcomingSessions.map(sess => (
                  <div key={sess.id} className={`${styles.upcomingCard} card`}>
                    <div className={styles.upcomingLeft}>
                      <div className={styles.upcomingDate}>
                        <div className={styles.upcomingDay}>{sess.date.split(',')[0]}</div>
                        <div className={styles.upcomingDateNum}>{sess.date.split(' ').slice(-2).join(' ')}</div>
                      </div>
                      <div>
                        <div className={styles.upcomingTitle}>{sess.iTeach} ↔ {sess.theyTeach}</div>
                        <div className={styles.upcomingWith}>with {sess.partner.name}</div>
                        <div className={styles.requestMeta} style={{ marginTop: 6 }}>
                          <span><Clock size={12} /> {sess.time} · {sess.duration} min</span>
                          <span><Video size={12} /> Video call</span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.upcomingActions}>
                      <Link href={ROUTES.session(sess.sessionId)} className="btn btn-primary btn-sm">
                        <Video size={14} /> Join room
                      </Link>
                      <button className="btn btn-outline btn-sm">Reschedule</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed */}
          {activeTab === 'completed' && (
            <div>
              <div className={styles.creditsEarned}>
                <Award size={20} style={{ color: 'var(--color-saffron)' }} />
                <strong>You&apos;ve completed {completedSessions.length} swaps</strong> and earned <strong>3 Growly credits</strong>
              </div>
              <h2 className={styles.sectionTitle}>Past sessions</h2>
              <div className={styles.requestList}>
                {completedSessions.map(sess => (
                  <div key={sess.id} className={`${styles.requestCard} card`}>
                    <div className={styles.requestHeader}>
                      <Link href={ROUTES.profile(sess.partner.id)} className={styles.requestUser}>
                        <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>{sess.partner.initials}</div>
                        <div>
                          <div className={styles.requestName}>{sess.partner.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{sess.date} · {sess.duration} min</div>
                        </div>
                      </Link>
                      <div style={{ display: 'flex', gap: 2 }}>
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={14} fill={s <= sess.rating ? 'var(--color-saffron)' : 'none'} stroke={s <= sess.rating ? 'var(--color-saffron)' : 'var(--color-border)'} strokeWidth={1.5} />
                        ))}
                      </div>
                    </div>
                    <div className={styles.completedExchange}>
                      <span className="badge badge-teal">✓ {sess.iTeach} ↔ {sess.theyTeach}</span>
                    </div>
                    <div className={styles.requestMessage}>&quot;{sess.review}&quot;</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <button className="btn btn-outline btn-sm"><Zap size={13} /> Swap again</button>
                      <Link href={ROUTES.messages} className="btn btn-ghost btn-sm"><MessageSquare size={13} /> Message</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {swapTarget && (
        <SwapRequestModal targetUser={swapTarget} onClose={() => setSwapTarget(null)} />
      )}
    </AppShell>
    </AuthGuard>
  );
}
