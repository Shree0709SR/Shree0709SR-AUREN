'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Search, Sparkles, UserCheck, UserPlus, X, Zap } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { DemoBadge } from '@/components/ui/DemoBadge';
import Modal from '@/components/ui/Modal';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { ROUTES } from '@/lib/utils';

interface DiscoverPerson {
  userId: string;
  name: string;
  avatar?: string;
  headline: string;
  about?: string;
  currentRole: string;
  city: string;
  skillsOffered: Array<{ name: string; proficiency: string }>;
  skillsWanted: string[];
  availability?: Array<{ day: string; startTime: string; endTime: string }>;
  preferredMethod: string;
  completionScore: number;
  exchangeEnabled?: boolean;
  isExchangeReady: boolean;
  isDemo?: boolean;
  isFollowing: boolean;
  connectionStatus: string;
}

interface DiscoverPayload {
  mySummary: {
    completionScore: number;
    isExchangeReady: boolean;
    activeSwapCount: number;
    maxActiveSwaps: number;
    incomingRequests: Array<{
      id: string;
      sender: { id: string; name: string; headline?: string };
      teachSkill: string;
      learnSkill: string;
      proposedAvailability: string;
      status: string;
      swapId?: string;
    }>;
    sentRequests: Array<{
      id: string;
      receiver: { id: string; name: string; headline?: string };
      teachSkill: string;
      learnSkill: string;
      status: string;
      swapId?: string;
    }>;
    activeSwaps: Array<{
      id: string;
      partner: { id: string; name: string };
      myTeachSkill: string;
      myLearnSkill: string;
    }>;
    completedSwaps: Array<{ id: string; partner: { name: string }; myTeachSkill: string; myLearnSkill: string }>;
  } | null;
  people: DiscoverPerson[];
  recommendations: Array<{ person: DiscoverPerson; reason: string }>;
}

export default function SkillsPage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [categoryTab, setCategoryTab] = useState<'all' | 'exchange_ready' | 'connected' | 'following'>('all');
  const [mySkills, setMySkills] = useState<{ offered: Array<{ name: string; proficiency: string }>; wanted: string[] }>({
    offered: [],
    wanted: [],
  });
  const [data, setData] = useState<DiscoverPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  // Profile completion modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    headline: '',
    about: '',
    currentRole: '',
    education: '',
    city: '',
    skillsOfferedText: '',
    skillsWantedText: '',
    languagesText: 'English',
    availabilityDay: 'Sat' as 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun',
    availabilityStart: '18:00',
    availabilityEnd: '20:00',
    preferredMethod: 'video' as 'video' | 'chat' | 'hybrid',
    exchangeEnabled: true,
  });

  // Exchange request modal
  const [exchangeTarget, setExchangeTarget] = useState<DiscoverPerson | null>(null);
  const [reqForm, setReqForm] = useState({
    teachSkill: '',
    learnSkill: '',
    format: 'video' as 'video' | 'chat' | 'hybrid',
    proposedAvailability: 'Saturday 6:00 PM IST',
    message: '',
  });

  const loadDiscover = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      if (skillFilter.trim()) sp.set('skill', skillFilter.trim());
      const [res, profRes] = await Promise.all([
        apiFetch<DiscoverPayload>(`/api/skills/discover?${sp.toString()}`),
        apiFetch<{ profile: { skillsOffered?: Array<{ name: string; proficiency: string }>; skillsWanted?: string[] } }>('/api/skills/profile').catch(() => null),
      ]);
      setData(res.data);
      if (profRes?.data?.profile) {
        setMySkills({
          offered: profRes.data.profile.skillsOffered ?? [],
          wanted: profRes.data.profile.skillsWanted ?? [],
        });
      }
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [user, q, skillFilter]);

  useEffect(() => {
    if (user) void loadDiscover();
  }, [user, loadDiscover]);

  const openProfileEditor = async () => {
    try {
      const res = await apiFetch<{ profile: Record<string, unknown> }>('/api/skills/profile');
      const p = res.data.profile;
      const offered = Array.isArray(p.skillsOffered)
        ? (p.skillsOffered as Array<{ name: string }>).map((s) => s.name).join(', ')
        : '';
      const wanted = Array.isArray(p.skillsWanted) ? (p.skillsWanted as string[]).join(', ') : '';
      const langs = Array.isArray(p.languages) ? (p.languages as string[]).join(', ') : 'English';
      setProfileForm((f) => ({
        ...f,
        displayName: String(p.displayName ?? user?.name ?? ''),
        headline: String(p.headline ?? ''),
        about: String(p.about ?? ''),
        currentRole: String(p.currentRole ?? ''),
        education: String(p.education ?? ''),
        city: String(p.city ?? ''),
        skillsOfferedText: offered,
        skillsWantedText: wanted,
        languagesText: langs,
        exchangeEnabled: Boolean(p.exchangeEnabled ?? p.isExchangeReady ?? true),
      }));
    } catch {
      // use defaults
    }
    setShowProfileModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const skillsOffered = profileForm.skillsOfferedText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, proficiency: 'intermediate' as const }));
      const skillsWanted = profileForm.skillsWantedText.split(',').map((s) => s.trim()).filter(Boolean);
      const languages = profileForm.languagesText.split(',').map((s) => s.trim()).filter(Boolean);

      await fetch('/api/skills/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          displayName: profileForm.displayName,
          headline: profileForm.headline,
          about: profileForm.about,
          currentRole: profileForm.currentRole,
          education: profileForm.education,
          city: profileForm.city,
          skillsOffered,
          skillsWanted,
          languages,
          availability: [{ day: profileForm.availabilityDay, startTime: profileForm.availabilityStart, endTime: profileForm.availabilityEnd }],
          preferredMethod: profileForm.preferredMethod,
          exchangeEnabled: profileForm.exchangeEnabled,
        }),
      });
      setShowProfileModal(false);
      setNotice({ type: 'success', message: 'Skills profile updated.' });
      await loadDiscover();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleFollow = async (targetUserId: string) => {
    try {
      await apiPost('/api/social/follow', { targetUserId });
      await loadDiscover();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleConnect = async (targetUserId: string) => {
    try {
      await apiPost('/api/social/connect', { targetUserId, action: 'send' });
      setNotice({ type: 'success', message: 'Connection request sent.' });
      await loadDiscover();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleSendSwapRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exchangeTarget) return;
    try {
      await apiPost('/api/skills/requests', {
        receiverId: exchangeTarget.userId,
        ...reqForm,
      });
      setExchangeTarget(null);
      setNotice({ type: 'success', message: `Skill-exchange request sent to ${exchangeTarget.name}.` });
      await loadDiscover();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleRespondRequest = async (requestId: string, action: 'accept' | 'reject' | 'cancel') => {
    try {
      await apiPost(`/api/skills/requests/${requestId}/respond`, { action });
      setNotice({ type: 'success', message: `Request ${action}ed.` });
      await loadDiscover();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const my = data?.mySummary;
  const filteredPeople = (data?.people ?? []).filter((p) => {
    if (categoryTab === 'exchange_ready') return p.isExchangeReady && p.exchangeEnabled !== false;
    if (categoryTab === 'connected') return p.connectionStatus === 'connected';
    if (categoryTab === 'following') return p.isFollowing;
    return true;
  });
  const pendingIncomingCount = my?.incomingRequests.filter((r) => r.status === 'pending').length ?? 0;

  return (
    <AuthGuard
      title="Sign in to access Skills & Connections"
      description="Skill profiles, peer exchange opportunities, and skill-swap requests are private to signed-in Growly members."
    >
    <AppShell>
      <div className="dash-container">
        <div className="dash-header">
          <div>
            <h1 className="dash-title">Skills &amp; Exchange Dashboard</h1>
            <p className="dash-subtitle">
              Manage skills you offer and want to learn, review exchange requests, and connect with verified peers.
            </p>
          </div>
          {user && (
            <div className="dash-actions">
              <Link href="/skills/swaps" className="btn btn-outline btn-sm">
                Swap Hub ({my?.activeSwapCount ?? 0}/{my?.maxActiveSwaps ?? 5})
              </Link>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void openProfileEditor()}>
                Edit Skills Profile ({my?.completionScore ?? 0}%)
              </button>
            </div>
          )}
        </div>

        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {/* Overview KPI Strip */}
        <div className="dash-kpis">
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Skills Offered</span>
            <span className="dash-kpi-value">{mySkills.offered.length}</span>
            <span className="dash-kpi-sub">What you teach</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Skills Wanted</span>
            <span className="dash-kpi-value">{mySkills.wanted.length}</span>
            <span className="dash-kpi-sub">Your learning goals</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Active Swaps</span>
            <span className="dash-kpi-value">{my?.activeSwapCount ?? 0}/{my?.maxActiveSwaps ?? 5}</span>
            <span className="dash-kpi-sub">{my?.completedSwaps.length ?? 0} completed</span>
          </div>
          <div className="card dash-kpi-card">
            <span className="dash-kpi-label">Incoming Requests</span>
            <span className="dash-kpi-value">{pendingIncomingCount}</span>
            <span className="dash-kpi-sub">{my?.completionScore ?? 0}% profile strength</span>
          </div>
        </div>

        <div className="dash-shell-3">
          {/* LEFT AREA */}
          <aside className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 15, fontWeight: 800 }}>My Skills &amp; Swaps</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void openProfileEditor()}>Edit</button>
            </div>
            <>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Skills I Offer ({mySkills.offered.length})
                </div>
                {mySkills.offered.length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Add skills you can teach so peers can match with you.</p>
                ) : (
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {mySkills.offered.map((s) => (
                      <span key={s.name} className="badge badge-teal">{s.name}</span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Skills I Want ({mySkills.wanted.length})
                </div>
                {mySkills.wanted.length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Add target skills you want to learn.</p>
                ) : (
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {mySkills.wanted.map((w) => (
                      <span key={w} className="badge badge-saffron">{w}</span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Active Swaps ({my?.activeSwaps.length ?? 0})
                </div>
                {(my?.activeSwaps ?? []).length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No active swaps yet.</p>
                ) : (
                  (my?.activeSwaps ?? []).map((sw) => (
                    <Link key={sw.id} href={`/skills/swaps/${sw.id}`} style={{ display: 'block', padding: '8px 10px', borderRadius: 8, background: 'var(--color-primary-subtle)', marginBottom: 6, textDecoration: 'none', color: 'var(--color-text)', fontSize: 12 }}>
                      <strong>{sw.partner.name}</strong>
                      <div style={{ color: 'var(--color-text-secondary)' }}>{sw.myTeachSkill} ↔ {sw.myLearnSkill}</div>
                    </Link>
                  ))
                )}
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Incoming Requests ({pendingIncomingCount})
                </div>
                {pendingIncomingCount === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No pending requests.</p>
                ) : (
                  (my?.incomingRequests ?? []).filter((r) => r.status === 'pending').map((r) => (
                    <div key={r.id} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', marginBottom: 6, fontSize: 12 }}>
                      <strong>{r.sender.name}</strong>
                      <div>{r.teachSkill} ↔ {r.learnSkill}</div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleRespondRequest(r.id, 'accept')}><Check size={12} /> Accept</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleRespondRequest(r.id, 'reject')}><X size={12} /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Sent Requests ({my?.sentRequests.filter((r) => r.status === 'pending').length ?? 0})
                </div>
                {(my?.sentRequests ?? []).filter((r) => r.status === 'pending').map((r) => (
                  <div key={r.id} style={{ padding: 8, borderRadius: 8, background: 'var(--color-bg-secondary)', marginBottom: 6, fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{r.receiver.name}</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleRespondRequest(r.id, 'cancel')}>Cancel</button>
                  </div>
                ))}
              </div>
            </>
          </aside>

          {/* CENTER — PEOPLE DISCOVERY */}
          <main style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1.5px solid var(--color-border)', borderRadius: 999, flex: '1 1 200px', minWidth: 0 }}>
                  <Search size={14} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                  <input type="search" placeholder="Search people, roles, or cities…" value={q} onChange={(e) => setQ(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13, minWidth: 0 }} />
                </div>
                <input type="text" className="form-input" placeholder="Filter by skill…" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} style={{ flex: '0 1 190px', minWidth: 150 }} />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([
                  ['all', `All (${data?.people.length ?? 0})`],
                  ['exchange_ready', 'Exchange Ready'],
                  ['connected', 'Connected'],
                  ['following', 'Following'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`chip chip-selectable ${categoryTab === key ? 'selected' : ''}`}
                    onClick={() => setCategoryTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading professionals…</div>
            ) : filteredPeople.length === 0 ? (
              <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
                No matching skill profiles found for the current filters.
              </div>
            ) : (
              <div className="dash-cards-auto">
                {filteredPeople.map((p) => (
                  <div key={p.userId} className="card card-hoverable" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <UserAvatar userId={p.userId} name={p.name} avatar={p.avatar} size={42} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Link href={ROUTES.profile(p.userId)} style={{ fontWeight: 700, fontSize: 15, color: 'inherit', textDecoration: 'none' }}>{p.name}</Link>
                          <DemoBadge show={Boolean(p.isDemo)} />
                          {p.isExchangeReady && p.exchangeEnabled !== false && <span className="badge badge-teal">Exchange Ready</span>}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>{p.headline}</div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>
                          {[p.currentRole, p.city, p.preferredMethod ? `Format: ${p.preferredMethod}` : ''].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    </div>

                    {p.about && (
                      <p style={{ fontSize: 12.5, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.45 }}>
                        {p.about.slice(0, 110)}{p.about.length > 110 ? '…' : ''}
                      </p>
                    )}

                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 4 }}>Teaches</div>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {p.skillsOffered.slice(0, 3).map((s) => (
                          <span key={s.name} className="chip" style={{ fontSize: 11 }}>{s.name} ({s.proficiency})</span>
                        ))}
                      </div>
                    </div>

                    {p.skillsWanted.length > 0 && (
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 4 }}>Wants to learn</div>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {p.skillsWanted.slice(0, 3).map((w) => (
                            <span key={w} className="chip" style={{ fontSize: 11, background: 'rgba(242,140,40,0.12)' }}>{w}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {p.availability && p.availability.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                        Available: {p.availability.map((a) => `${a.day} ${a.startTime}-${a.endTime}`).join(', ')}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                      <Link href={ROUTES.profile(p.userId)} className="btn btn-outline btn-sm">Profile</Link>
                      {user && (
                        <>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleFollow(p.userId)}>
                            {p.isFollowing ? 'Following' : 'Follow'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={p.connectionStatus !== 'none'}
                            onClick={() => void handleConnect(p.userId)}
                          >
                            {p.connectionStatus === 'connected' ? <><UserCheck size={12} /> Connected</> : p.connectionStatus === 'pending_sent' ? 'Pending' : <><UserPlus size={12} /> Connect</>}
                          </button>
                          {p.isExchangeReady && p.exchangeEnabled !== false && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setExchangeTarget(p);
                                setReqForm((f) => ({ ...f, learnSkill: p.skillsOffered[0]?.name ?? '' }));
                              }}
                            >
                              <Zap size={12} /> Request Exchange
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>

          {/* RIGHT AREA — AI RECOMMENDATIONS */}
          <aside className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} style={{ color: 'var(--color-saffron)' }} /> Recommended Matches
            </h3>
            {(data?.recommendations ?? []).map(({ person, reason }) => (
              <div key={person.userId} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                <strong>{person.name}</strong>
                <div style={{ color: 'var(--color-text-muted)', marginTop: 2 }}>{person.headline}</div>
                <div style={{ color: 'var(--color-primary-text)', marginTop: 4 }}>{reason}</div>
              </div>
            ))}
          </aside>
        </div>
      </div>

      {/* Edit Skills Profile Modal */}
      <Modal open={showProfileModal} title="Complete Your Skills Profile" wide onClose={() => setShowProfileModal(false)}>
        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="responsive-grid-2">
            <input type="text" required className="form-input" placeholder="Full display name *" value={profileForm.displayName} onChange={(e) => setProfileForm((f) => ({ ...f, displayName: e.target.value }))} />
            <input type="text" required className="form-input" placeholder="Current role *" value={profileForm.currentRole} onChange={(e) => setProfileForm((f) => ({ ...f, currentRole: e.target.value }))} />
          </div>
          <input type="text" required className="form-input" placeholder="Professional headline *" value={profileForm.headline} onChange={(e) => setProfileForm((f) => ({ ...f, headline: e.target.value }))} />
          <textarea rows={3} required className="form-input" placeholder="About section *" value={profileForm.about} onChange={(e) => setProfileForm((f) => ({ ...f, about: e.target.value }))} />
          <div className="responsive-grid-2">
            <input type="text" required className="form-input" placeholder="Skills offered (comma-separated) *" value={profileForm.skillsOfferedText} onChange={(e) => setProfileForm((f) => ({ ...f, skillsOfferedText: e.target.value }))} />
            <input type="text" required className="form-input" placeholder="Skills wanted (comma-separated) *" value={profileForm.skillsWantedText} onChange={(e) => setProfileForm((f) => ({ ...f, skillsWantedText: e.target.value }))} />
          </div>
          <div className="responsive-grid-3">
            <input type="text" required className="form-input" placeholder="Languages *" value={profileForm.languagesText} onChange={(e) => setProfileForm((f) => ({ ...f, languagesText: e.target.value }))} />
            <select className="form-input" value={profileForm.availabilityDay} onChange={(e) => setProfileForm((f) => ({ ...f, availabilityDay: e.target.value as typeof profileForm.availabilityDay }))}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="form-input" value={profileForm.preferredMethod} onChange={(e) => setProfileForm((f) => ({ ...f, preferredMethod: e.target.value as typeof profileForm.preferredMethod }))}>
              <option value="video">Video</option>
              <option value="chat">Chat</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={profileForm.exchangeEnabled}
              onChange={(e) => setProfileForm((f) => ({ ...f, exchangeEnabled: e.target.checked }))}
            />
            <span style={{ fontSize: 13 }}>
              Opt in to Skill Exchange discovery &amp; recommendations (only complete profiles appear)
            </span>
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowProfileModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Save Profile</button>
          </div>
        </form>
      </Modal>

      {/* Send Skill-Exchange Request Modal */}
      <Modal open={Boolean(exchangeTarget)} title={`Request Skill Exchange with ${exchangeTarget?.name ?? ''}`} onClose={() => setExchangeTarget(null)}>
        <form onSubmit={handleSendSwapRequest} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required className="form-input" placeholder="Skill you can teach *" value={reqForm.teachSkill} onChange={(e) => setReqForm((f) => ({ ...f, teachSkill: e.target.value }))} />
          <input type="text" required className="form-input" placeholder="Skill you want to learn *" value={reqForm.learnSkill} onChange={(e) => setReqForm((f) => ({ ...f, learnSkill: e.target.value }))} />
          <input type="text" required className="form-input" placeholder="Proposed availability *" value={reqForm.proposedAvailability} onChange={(e) => setReqForm((f) => ({ ...f, proposedAvailability: e.target.value }))} />
          <textarea rows={2} className="form-input" placeholder="Message (optional)" value={reqForm.message} onChange={(e) => setReqForm((f) => ({ ...f, message: e.target.value }))} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setExchangeTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Send Exchange Request</button>
          </div>
        </form>
      </Modal>
    </AppShell>
    </AuthGuard>
  );
}
