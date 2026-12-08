'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Calendar, Check, Clock, Heart, HelpCircle, MessageSquare, Play, Radio, Users, X,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import LiveKitRoomView from '@/components/video/LiveKitRoomView';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';

interface EventDetailPayload {
  event: {
    id: string;
    eventType: 'live_session' | 'webinar';
    title: string;
    description: string;
    category: string;
    topic: string;
    language: string;
    objectives: string[];
    prerequisites: string[];
    agenda: string[];
    organizer: { userId: string; name: string; organization?: string; bio?: string };
    speakers: Array<{ name: string; role: string }>;
    startsAt: string;
    endsAt: string;
    accessType: string;
    maxParticipants: number;
    customQuestions: string[];
    status: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    registrationCount: number;
    isOrganizer: boolean;
    myRegistrationStatus: string | null;
    isLiked: boolean;
    isSaved: boolean;
    canJoinNow: boolean;
    isDemo?: boolean;
  };
  posts: Array<{ id: string; kind: 'question' | 'comment'; body: string; user: { name: string }; createdAt: string }>;
  organizerDashboard: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    waitlisted: number;
    attended: number;
    registrations: Array<{
      id: string;
      status: string;
      answers: Array<{ question: string; answer: string }>;
      user: { id: string; name: string; email?: string; headline?: string };
    }>;
  } | null;
}

export default function TalkEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<EventDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [inRoom, setInRoom] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [postBody, setPostBody] = useState('');
  const [postKind, setPostKind] = useState<'question' | 'comment'>('question');
  const [countdownText, setCountdownText] = useState('');

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<EventDetailPayload>(`/api/learn/events/${id}`);
      setData(res.data);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) void loadEvent();
  }, [user, loadEvent]);

  useEffect(() => {
    if (!data?.event) return;
    const updateCountdown = () => {
      const diff = new Date(data.event.startsAt).getTime() - 5 * 60 * 1000 - Date.now();
      if (diff <= 0) {
        setCountdownText('');
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdownText(`${hrs}h ${mins}m ${secs}s until room opens`);
    };
    updateCountdown();
    const t = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(t);
  }, [data]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    try {
      const formattedAnswers = data.event.customQuestions.map((q, idx) => ({
        question: q,
        answer: answers[idx] ?? '',
      }));
      const res = await apiPost<{ registration: { status: string } }>(`/api/learn/events/${id}/register`, {
        answers: formattedAnswers,
      });
      setNotice({ type: 'success', message: `Registration submitted (${res.data.registration.status}).` });
      await loadEvent();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleReviewReg = async (regId: string, status: 'approved' | 'rejected' | 'waitlisted') => {
    try {
      await apiPatch(`/api/learn/events/${id}/registrations/${regId}`, { status });
      setNotice({ type: 'success', message: `Registration marked ${status}.` });
      await loadEvent();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleInteract = async (action: 'like' | 'save' | 'question' | 'comment') => {
    try {
      await apiPost(`/api/learn/events/${id}/interact`, {
        action,
        body: action === 'question' || action === 'comment' ? postBody : undefined,
      });
      if (action === 'question' || action === 'comment') setPostBody('');
      await loadEvent();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleStatusChange = async (status: 'live' | 'ended') => {
    try {
      await apiPatch(`/api/learn/events/${id}`, { status });
      await loadEvent();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  if (!user) {
    return (
      <AuthGuard title="Sign in to view session details" description="Register for live webinars, join moderated rooms, and participate in Q&A after signing in.">
        <></>
      </AuthGuard>
    );
  }

  if (loading) {
    return (
      <AppShell>
        <div style={{ maxWidth: 960, margin: '32px auto', padding: 24 }} className="card">Loading event…</div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <div style={{ maxWidth: 960, margin: '32px auto', padding: 24 }}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          <Link href="/learn" className="btn btn-outline btn-sm">← Back to Learning</Link>
        </div>
      </AppShell>
    );
  }

  const { event, posts, organizerDashboard } = data;

  return (
    <AppShell>
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '24px var(--space-6)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/learn" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> Back to Learning</Link>
          {event.isOrganizer && (
            <div style={{ display: 'flex', gap: 8 }}>
              {event.status !== 'live' && (
                <button type="button" className="btn btn-saffron btn-sm" onClick={() => void handleStatusChange('live')}>
                  <Radio size={14} /> Start Live Session
                </button>
              )}
              {event.status === 'live' && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleStatusChange('ended')}>
                  End Event
                </button>
              )}
            </div>
          )}
        </div>

        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {inRoom ? (
          <LiveKitRoomView
            kind="learning_event"
            targetId={event.id}
            title={event.title}
            isDemo={Boolean(event.isDemo)}
            onLeave={() => setInRoom(false)}
            onEndSession={event.isOrganizer ? () => handleStatusChange('ended') : undefined}
          />
        ) : (
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className={`badge ${event.status === 'live' ? 'badge-live' : 'badge-saffron'}`}>{event.status}</span>
              {event.isDemo && <span className="badge badge-saffron">DEMO SESSION</span>}
              <span className="chip">{event.category}</span>
              <span className="chip">{event.accessType}</span>
              <span className="chip">{event.language}</span>
            </div>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800 }}>{event.title}</h1>
            <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginTop: 8, lineHeight: 1.6 }}>{event.description}</p>

            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13, color: 'var(--color-text-muted)', marginTop: 14 }}>
              <span>Host: <strong>{event.organizer.name}</strong> {event.organizer.organization ? `(${event.organizer.organization})` : ''}</span>
              <span><Calendar size={13} /> {formatDate(event.startsAt, true)}</span>
              <span><Users size={13} /> {event.registrationCount}/{event.maxParticipants} registered</span>
              <span>{event.viewCount} views</span>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              {event.canJoinNow ? (
                <button type="button" className="btn btn-primary" onClick={() => setInRoom(true)}>
                  <Play size={15} /> Join Live Room
                </button>
              ) : countdownText ? (
                <div className="badge badge-neutral" style={{ padding: '8px 14px', fontSize: 13 }}>
                  <Clock size={14} /> {countdownText}
                </div>
              ) : null}

              {user && (
                <>
                  <button type="button" className={`btn btn-sm ${event.isLiked ? 'btn-saffron' : 'btn-outline'}`} onClick={() => void handleInteract('like')}>
                    <Heart size={14} /> {event.likeCount}
                  </button>
                  <button type="button" className={`btn btn-sm ${event.isSaved ? 'btn-teal' : 'btn-outline'}`} onClick={() => void handleInteract('save')}>
                    {event.isSaved ? 'Saved' : 'Save'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Registration Box (when not organizer and not yet registered) */}
        {user && !event.isOrganizer && !event.myRegistrationStatus && event.status !== 'ended' && (
          <form onSubmit={handleRegister} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800 }}>Register for this Event</h2>
            {event.customQuestions.map((q, idx) => (
              <div key={idx} className="form-group">
                <label className="form-label">{q}</label>
                <input type="text" required className="form-input" value={answers[idx] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [idx]: e.target.value }))} />
              </div>
            ))}
            <div>
              <button type="submit" className="btn btn-primary btn-sm">Complete Registration</button>
            </div>
          </form>
        )}

        {event.myRegistrationStatus && (
          <div className="card" style={{ padding: 14, fontSize: 13 }}>
            Your registration status: <strong style={{ textTransform: 'uppercase' }}>{event.myRegistrationStatus}</strong>
          </div>
        )}

        {/* Organizer Management Dashboard */}
        {organizerDashboard && (
          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12 }}>Organizer Management Dashboard</h2>
            <div className="responsive-grid-3" style={{ marginBottom: 16, fontSize: 12 }}>
              {[
                ['Total', organizerDashboard.total],
                ['Pending', organizerDashboard.pending],
                ['Approved', organizerDashboard.approved],
                ['Rejected', organizerDashboard.rejected],
                ['Waitlisted', organizerDashboard.waitlisted],
                ['Attended', organizerDashboard.attended],
              ].map(([label, val]) => (
                <div key={String(label)} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{val}</div>
                  <div style={{ color: 'var(--color-text-muted)' }}>{label}</div>
                </div>
              ))}
            </div>
            {organizerDashboard.registrations.map((r) => (
              <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--color-border)', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <strong>{r.user.name}</strong> <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>({r.user.email})</span>
                  <span className="badge badge-neutral" style={{ marginLeft: 8 }}>{r.status}</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleReviewReg(r.id, 'approved')}><Check size={12} /> Approve</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleReviewReg(r.id, 'waitlisted')}>Waitlist</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleReviewReg(r.id, 'rejected')}><X size={12} /> Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Q&A & Comments */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Q&A & Comments ({posts.length})</h2>
          {user && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <select className="form-input" value={postKind} onChange={(e) => setPostKind(e.target.value as 'question' | 'comment')} style={{ width: 'auto' }}>
                <option value="question">Question</option>
                <option value="comment">Comment</option>
              </select>
              <input type="text" className="form-input" placeholder="Ask a question or leave a comment…" value={postBody} onChange={(e) => setPostBody(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleInteract(postKind)}>Post</button>
            </div>
          )}
          {posts.map((p) => (
            <div key={p.id} style={{ padding: '10px 0', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
              <span className="badge badge-neutral" style={{ marginRight: 8 }}>
                {p.kind === 'question' ? <HelpCircle size={11} /> : <MessageSquare size={11} />} {p.kind}
              </span>
              <strong>{p.user.name}:</strong> {p.body}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
