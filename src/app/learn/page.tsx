'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen, Calendar, Clock, Heart, MessageSquare, Plus, Radio, Search, Sparkles, TrendingUp, Users, X,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';
import { formatPrice } from '@/lib/utils';

type FeedFilter =
  | 'all'
  | 'live_now'
  | 'upcoming'
  | 'webinars'
  | 'courses'
  | 'workshops'
  | 'free'
  | 'paid'
  | 'technical'
  | 'professional'
  | 'student';

interface LearningFeedPayload {
  myLearning: {
    registeredEvents: Array<{ id: string; title: string; myRegistrationStatus: string; startsAt: string }>;
    upcomingEvents: Array<{ id: string; title: string; startsAt: string }>;
    myWebinars: Array<{ id: string; title: string }>;
    myCourses: Array<{ id: string; title: string; progressPercent: number }>;
    continueLearning: Array<{ id: string; title: string; progressPercent: number }>;
    pendingRegistrations: Array<{ id: string; title: string }>;
    acceptedRegistrations: Array<{ id: string; title: string }>;
    rejectedRegistrations: Array<{ id: string; title: string }>;
    waitlistedEvents: Array<{ id: string; title: string }>;
    savedEvents: Array<{ id: string; title: string }>;
    myHostedEvents: Array<{ id: string; title: string; eventType: string; status: string; registrationCount: number }>;
    eventNotifications: Array<{ id: string; title: string; href?: string; read: boolean }>;
  };
  feed: Array<{
    kind: 'event' | 'course';
    id: string;
    eventType?: 'live_session' | 'webinar';
    title: string;
    description: string;
    category: string;
    audienceTag?: string;
    isWorkshop?: boolean;
    isFree: boolean;
    price: number;
    startsAt?: string;
    status?: string;
    organizer?: { userId: string; name: string; organization?: string };
    instructor?: { userId: string; name: string; organization?: string };
    registrationCount?: number;
    likeCount?: number;
    commentCount?: number;
    viewCount?: number;
    enrollmentCount?: number;
    level?: string;
    rating?: number;
    estimatedDuration?: string;
    isDemo?: boolean;
    myRegistrationStatus?: string | null;
    isEnrolled?: boolean;
    progressPercent?: number;
    canJoinNow?: boolean;
  }>;
  trending: {
    mostRegistered: Array<{ id: string; title: string; registrationCount: number }>;
    mostViewed: Array<{ id: string; title: string; viewCount: number }>;
    mostLiked: Array<{ id: string; title: string; likeCount: number }>;
    mostCommented: Array<{ id: string; title: string; commentCount: number }>;
    mostRecognizedHosts: Array<{ userId: string; name: string; totalRegs: number; eventCount: number }>;
    trendingCourses: Array<{ id: string; title: string; enrollmentCount: number }>;
  };
  recommendations: {
    events: Array<{ item: { id: string; title: string; category: string }; reason: string }>;
    courses: Array<{ item: { id: string; title: string; category: string }; reason: string }>;
  };
}

const filters: Array<{ id: FeedFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'live_now', label: 'Live Now' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'webinars', label: 'Webinars' },
  { id: 'courses', label: 'Courses' },
  { id: 'workshops', label: 'Workshops' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
  { id: 'technical', label: 'Technical' },
  { id: 'professional', label: 'Professional' },
  { id: 'student', label: 'Student' },
];

export default function LearningDashboardPage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [sectionTab, setSectionTab] = useState<'feed' | 'enrolled' | 'completed' | 'sessions'>('feed');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [data, setData] = useState<LearningFeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const loadFeed = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const sp = new URLSearchParams({ filter, category, sort });
      if (q.trim()) sp.set('q', q.trim());
      if (dismissed.length) sp.set('dismissed', dismissed.join(','));
      const res = await apiFetch<LearningFeedPayload>(`/api/learn/feed?${sp.toString()}`);
      setData(res.data);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [user, filter, category, sort, q, dismissed]);

  useEffect(() => {
    if (user) void loadFeed();
  }, [user, loadFeed]);

  const handleQuickRegister = async (eventId: string) => {
    try {
      const res = await apiPost<{ registration: { status: string } }>(`/api/learn/events/${eventId}/register`, {});
      setNotice({ type: 'success', message: `Registration ${res.data.registration.status}!` });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const ml = data?.myLearning;
  const completedCourses = (ml?.myCourses ?? []).filter((c) => c.progressPercent >= 100);
  const ongoingCourses = (ml?.myCourses ?? []).filter((c) => c.progressPercent < 100);
  const avgProgress = ml?.myCourses.length
    ? Math.round(ml.myCourses.reduce((acc, c) => acc + c.progressPercent, 0) / ml.myCourses.length)
    : 0;

  return (
    <AuthGuard
      title="Sign in to access Learning Dashboard"
      description="Your enrolled courses, progress tracking, upcoming live sessions, and personalized recommendations require an authenticated Growly account."
    >
    <AppShell>
      <div className="dash-container">
        {/* Header */}
        <div className="dash-header">
          <div>
            <h1 className="dash-title">Learning Dashboard</h1>
            <p className="dash-subtitle">
              Track enrolled courses, progress milestones, upcoming sessions, and live learning opportunities.
            </p>
          </div>
          <div className="dash-actions">
            <Link href="/learn/talks" className="btn btn-outline btn-sm">Talks Directory</Link>
            <Link href="/learn/courses" className="btn btn-outline btn-sm">Courses Directory</Link>
            <Link href="/learn/host" className="btn btn-primary btn-sm">
              <Plus size={14} /> Create &amp; Host
            </Link>
          </div>
        </div>

        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {/* Overview KPI Strip */}
        <div className="dash-kpis">
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Enrolled Courses</span>
            <span className="dash-kpi-value">{ml?.myCourses.length ?? 0}</span>
            <span className="dash-kpi-sub">{ongoingCourses.length} in progress</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Learning Progress</span>
            <span className="dash-kpi-value">{avgProgress}%</span>
            <span className="dash-kpi-sub">Average across courses</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Completed</span>
            <span className="dash-kpi-value">{completedCourses.length}</span>
            <span className="dash-kpi-sub">Courses finished</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Upcoming Sessions</span>
            <span className="dash-kpi-value">{ml?.upcomingEvents.length ?? 0}</span>
            <span className="dash-kpi-sub">{ml?.registeredEvents.length ?? 0} total registered</span>
          </div>
        </div>

        <div className="dash-shell-3">
          {/* LEFT SIDEBAR — MY LEARNING */}
          <aside className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800 }}>My Learning Activity</h2>
            <>
              <div className="responsive-grid-2" style={{ fontSize: 12 }}>
                {[
                  ['Registered', ml?.registeredEvents.length ?? 0],
                  ['Upcoming', ml?.upcomingEvents.length ?? 0],
                  ['Webinars', ml?.myWebinars.length ?? 0],
                  ['Courses', ml?.myCourses.length ?? 0],
                  ['Pending', ml?.pendingRegistrations.length ?? 0],
                  ['Accepted', ml?.acceptedRegistrations.length ?? 0],
                  ['Waitlisted', ml?.waitlistedEvents.length ?? 0],
                  ['Hosted', ml?.myHostedEvents.length ?? 0],
                ].map(([label, count]) => (
                  <div key={String(label)} style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--color-bg-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>

              {ml && ml.continueLearning.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 6 }}>Continue Learning</div>
                  {ml.continueLearning.slice(0, 3).map((c) => (
                    <Link key={c.id} href={`/learn/courses/${c.id}`} style={{ display: 'block', padding: '8px 10px', borderRadius: 8, background: 'var(--color-bg-secondary)', marginBottom: 6, fontSize: 12, textDecoration: 'none', color: 'var(--color-text)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{c.title}</strong>
                        <span>{c.progressPercent}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill progress-teal" style={{ width: `${c.progressPercent}%` }} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {ml && ml.myHostedEvents.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 6 }}>My Hosted Events</div>
                  {ml.myHostedEvents.slice(0, 4).map((ev) => (
                    <Link key={ev.id} href={`/learn/talks/${ev.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 12, textDecoration: 'none', color: 'var(--color-text)', gap: 8 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.title}</span>
                      <span className="badge badge-neutral">{ev.status}</span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          </aside>

          {/* CENTER — STRUCTURED SECTIONS & DISCOVERY FEED */}
          <main style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <div className="tabs">
              {([
                ['feed', `Discover Feed (${data?.feed.length ?? 0})`],
                ['enrolled', `Enrolled Courses (${ml?.myCourses.length ?? 0})`],
                ['sessions', `Upcoming Sessions (${ml?.upcomingEvents.length ?? 0})`],
                ['completed', `Completed (${completedCourses.length})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`tab-item ${sectionTab === key ? 'active' : ''}`}
                  onClick={() => setSectionTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {sectionTab === 'enrolled' ? (
              !(ml?.myCourses.length) ? (
                <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
                  You have not enrolled in any courses yet. Switch to Discover Feed to start a learning track.
                </div>
              ) : (
                <div className="dash-grid-2">
                  {ml.myCourses.map((c) => (
                    <Link key={c.id} href={`/learn/courses/${c.id}`} className="card card-hoverable" style={{ padding: 18, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span className="badge badge-teal">{c.progressPercent >= 100 ? 'Completed' : 'In Progress'}</span>
                        <strong style={{ fontSize: 13 }}>{c.progressPercent}%</strong>
                      </div>
                      <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--color-text)' }}>{c.title}</h3>
                      <div className="progress-bar">
                        <div className="progress-fill progress-teal" style={{ width: `${c.progressPercent}%` }} />
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : sectionTab === 'completed' ? (
              completedCourses.length === 0 ? (
                <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
                  No completed courses yet — complete lessons in your enrolled courses to earn certificates.
                </div>
              ) : (
                <div className="dash-grid-2">
                  {completedCourses.map((c) => (
                    <Link key={c.id} href={`/learn/courses/${c.id}`} className="card card-hoverable" style={{ padding: 18, textDecoration: 'none', color: 'inherit' }}>
                      <span className="badge badge-teal">✓ Completed (100%)</span>
                      <h3 style={{ fontSize: 15, fontWeight: 800, marginTop: 8 }}>{c.title}</h3>
                    </Link>
                  ))}
                </div>
              )
            ) : sectionTab === 'sessions' ? (
              !(ml?.upcomingEvents.length) ? (
                <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
                  No upcoming sessions registered yet. Browse webinars and live workshops in Discover Feed.
                </div>
              ) : (
                <div className="dash-grid-2">
                  {ml.upcomingEvents.map((ev) => (
                    <Link key={ev.id} href={`/learn/talks/${ev.id}`} className="card card-hoverable" style={{ padding: 18, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span className="badge badge-saffron" style={{ alignSelf: 'flex-start' }}>Upcoming Session</span>
                      <h3 style={{ fontSize: 15, fontWeight: 800 }}>{ev.title}</h3>
                      <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                        <Calendar size={12} style={{ verticalAlign: 'middle' }} /> {formatDate(ev.startsAt, true)}
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : (
              <>
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1.5px solid var(--color-border)', borderRadius: 999, flex: '1 1 200px', minWidth: 0 }}>
                  <Search size={14} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                  <input type="search" placeholder="Search webinars, courses, workshops…" value={q} onChange={(e) => setQ(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13, minWidth: 0 }} />
                </div>
                <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto', flex: '0 1 auto', padding: '8px 12px', fontSize: 13 }}>
                  <option value="all">All categories</option>
                  <option value="Web Dev">Web Dev</option>
                  <option value="AI & ML">AI & ML</option>
                  <option value="Design">Design</option>
                  <option value="Business">Business</option>
                  <option value="Cloud">Cloud</option>
                </select>
                <select className="form-input" value={sort} onChange={(e) => setSort(e.target.value as 'recent' | 'popular')} style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}>
                  <option value="recent">Date / Recent</option>
                  <option value="popular">Popularity</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {filters.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`chip chip-selectable ${filter === f.id ? 'selected' : ''}`}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading learning feed…</div>
            ) : !data?.feed.length ? (
              <div className="card" style={{ padding: 48, textAlign: 'center' }}>
                <BookOpen size={36} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                <h3 style={{ fontWeight: 700 }}>No published learning content yet</h3>
                <p style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '8px 0 16px' }}>
                  Use the Host Center to publish a live session, webinar, or course.
                </p>
                <Link href="/learn/host" className="btn btn-primary btn-sm">Open Host Center</Link>
              </div>
            ) : (
              data.feed.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="card card-hoverable" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${item.kind === 'course' ? 'badge-teal' : item.status === 'live' ? 'badge-live' : 'badge-saffron'}`}>
                        {item.kind === 'course' ? 'Course' : item.status === 'live' ? 'LIVE NOW' : item.eventType === 'live_session' ? 'Live Session' : 'Webinar'}
                      </span>
                      <span className="chip">{item.category}</span>
                      {item.isWorkshop && <span className="chip">Workshop</span>}
                      {item.kind === 'course' ? (
                        <>
                          {item.level && <span className="chip">{item.level}</span>}
                          {item.estimatedDuration && <span className="chip">{item.estimatedDuration}</span>}
                        </>
                      ) : (
                        <span className="chip">{item.isFree ? 'Free' : formatPrice(item.price)}</span>
                      )}
                      <DemoBadge show={Boolean(item.isDemo)} />
                    </div>
                    {item.myRegistrationStatus && (
                      <span className="badge badge-primary">Reg: {item.myRegistrationStatus}</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: 17, fontWeight: 800 }}>
                    <Link href={item.kind === 'course' ? `/learn/courses/${item.id}` : `/learn/talks/${item.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {item.title}
                    </Link>
                  </h3>
                  <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                    {item.description.slice(0, 180)}{item.description.length > 180 ? '…' : ''}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border)', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <span>By <strong>{item.kind === 'course' ? item.instructor?.name : item.organizer?.name}</strong></span>
                      {item.startsAt && <span><Calendar size={11} /> {formatDate(item.startsAt)}</span>}
                      {item.kind === 'event' ? (
                        <>
                          <span><Users size={11} /> {item.registrationCount}</span>
                          <span><Heart size={11} /> {item.likeCount}</span>
                          <span><MessageSquare size={11} /> {item.commentCount}</span>
                        </>
                      ) : (
                        <span><Users size={11} /> {item.enrollmentCount} enrolled</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {item.kind === 'event' && !item.myRegistrationStatus && user && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleQuickRegister(item.id)}>
                          Register
                        </button>
                      )}
                      <Link href={item.kind === 'course' ? `/learn/courses/${item.id}` : `/learn/talks/${item.id}`} className="btn btn-primary btn-sm">
                        {item.kind === 'course' ? (item.isEnrolled ? 'Continue' : 'View Course') : item.canJoinNow ? 'Join Room' : 'View Event'}
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
              </>
            )}
          </main>

          {/* RIGHT SIDEBAR — TRENDING & RECOMMENDATIONS */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Sparkles size={15} style={{ color: 'var(--color-saffron)' }} /> AI Recommendations
              </h3>
              {!data?.recommendations.events.length && !data?.recommendations.courses.length ? (
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No recommendations yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {data.recommendations.events.map(({ item, reason }) => (
                    <div key={item.id} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <Link href={`/learn/talks/${item.id}`} style={{ fontWeight: 700, color: 'var(--color-text)', textDecoration: 'none' }}>{item.title}</Link>
                        <button type="button" onClick={() => setDismissed((d) => [...d, item.id])} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }} title="Dismiss">
                          <X size={12} />
                        </button>
                      </div>
                      <div style={{ color: 'var(--color-primary-text)', marginTop: 4 }}>{reason}</div>
                    </div>
                  ))}
                  {data.recommendations.courses.map(({ item, reason }) => (
                    <div key={item.id} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <Link href={`/learn/courses/${item.id}`} style={{ fontWeight: 700, color: 'var(--color-text)', textDecoration: 'none' }}>{item.title}</Link>
                        <button type="button" onClick={() => setDismissed((d) => [...d, item.id])} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }} title="Dismiss">
                          <X size={12} />
                        </button>
                      </div>
                      <div style={{ color: 'var(--color-teal-text)', marginTop: 4 }}>{reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3 style={{ fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={15} style={{ color: 'var(--color-teal)' }} /> Trending Activity
              </h3>
              {[
                { label: 'Most Registered', items: data?.trending.mostRegistered ?? [], stat: (i: { registrationCount: number }) => `${i.registrationCount} reg` },
                { label: 'Most Viewed', items: data?.trending.mostViewed ?? [], stat: (i: { viewCount: number }) => `${i.viewCount} views` },
                { label: 'Most Liked', items: data?.trending.mostLiked ?? [], stat: (i: { likeCount: number }) => `${i.likeCount} likes` },
                { label: 'Most Commented', items: data?.trending.mostCommented ?? [], stat: (i: { commentCount: number }) => `${i.commentCount} comments` },
              ].map((sec) => (
                <div key={sec.label}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>{sec.label}</div>
                  {sec.items.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>—</div>
                  ) : (
                    sec.items.slice(0, 2).map((ev) => (
                      <Link key={ev.id} href={`/learn/talks/${ev.id}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '3px 0', color: 'var(--color-text)', textDecoration: 'none' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>{ev.title}</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>{sec.stat(ev as never)}</span>
                      </Link>
                    ))
                  )}
                </div>
              ))}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Recognized Hosts</div>
                {(data?.trending.mostRecognizedHosts ?? []).slice(0, 3).map((h) => (
                  <div key={h.userId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '3px 0' }}>
                    <span>{h.name}</span>
                    <span style={{ color: 'var(--color-text-muted)' }}>{h.eventCount} events</span>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Trending Courses</div>
                {(data?.trending.trendingCourses ?? []).slice(0, 3).map((c) => (
                  <Link key={c.id} href={`/learn/courses/${c.id}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '3px 0', color: 'var(--color-text)', textDecoration: 'none' }}>
                    <span>{c.title}</span>
                    <span style={{ color: 'var(--color-text-muted)' }}>{c.enrollmentCount}</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
    </AuthGuard>
  );
}
