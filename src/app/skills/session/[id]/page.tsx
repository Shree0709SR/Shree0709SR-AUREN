'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, Play, Star } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import LiveKitRoomView from '@/components/video/LiveKitRoomView';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPatch, errorMessage } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';

interface SessionPayload {
  session: {
    id: string;
    swapId: string;
    startsAt: string;
    endsAt: string;
    status: string;
    canJoinNow: boolean;
    participants: Array<{ id: string; name: string }>;
  };
}

export default function SwapSessionRoomPage() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<SessionPayload['session'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<'gate' | 'room' | 'rate'>('gate');
  const [countdown, setCountdown] = useState('');
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [skillsLearned, setSkillsLearned] = useState('');
  const [nextSuggestions, setNextSuggestions] = useState('');

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<SessionPayload>(`/api/skills/sessions/${id}`);
      setData(res.data.session);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) void loadSession();
  }, [user, loadSession]);

  useEffect(() => {
    if (!data) return;
    const tick = () => {
      const diff = new Date(data.startsAt).getTime() - 5 * 60 * 1000 - Date.now();
      if (diff <= 0) {
        setCountdown('');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${h}h ${m}m ${s}s until session opens`);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [data]);

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPatch(`/api/skills/sessions/${id}`, {
        action: 'rate',
        rating,
        feedback,
        skillsLearned,
        nextSuggestions,
      });
      setNotice({ type: 'success', message: 'Session feedback saved!' });
      await loadSession();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  if (!user) {
    return (
      <AuthGuard title="Sign in to join this session" description="Live 1-on-1 skill swap rooms are private to confirmed participants.">
        <></>
      </AuthGuard>
    );
  }

  if (loading || !data) {
    return (
      <AppShell>
        <div style={{ maxWidth: 920, margin: '24px auto', padding: 24 }}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          <div className="card" style={{ padding: 36, textAlign: 'center' }}>{loading ? 'Loading session…' : 'Session unavailable'}</div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '24px var(--space-6)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Link href={`/skills/swaps/${data.swapId}`} className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
          <ArrowLeft size={14} /> Back to My Swap
        </Link>

        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {phase === 'gate' && (
          <div className="card" style={{ padding: 28, textAlign: 'center' }}>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>1-on-1 Skill Session</h1>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 6 }}>
              Participants: {data.participants.map((p) => p.name).join(' & ')} · Scheduled: {formatDate(data.startsAt, true)}
            </p>
            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 12 }}>
              {data.canJoinNow ? (
                <button type="button" className="btn btn-primary" onClick={() => setPhase('room')}>
                  <Play size={15} /> Join Video Session
                </button>
              ) : countdown ? (
                <div className="badge badge-neutral" style={{ padding: '10px 16px', fontSize: 13 }}>
                  <Clock size={14} /> {countdown}
                </div>
              ) : (
                <div className="badge badge-neutral">Session status: {data.status}</div>
              )}
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setPhase('rate')}>
                Submit Post-Session Feedback
              </button>
            </div>
          </div>
        )}

        {phase === 'room' && (
          <LiveKitRoomView
            kind="swap_session"
            targetId={data.id}
            title={`Skill Swap: ${data.participants.map((p) => p.name).join(' ↔ ')}`}
            onLeave={() => setPhase('rate')}
            onEndSession={async () => {
              await apiPatch(`/api/skills/sessions/${data.id}`, { action: 'complete' });
            }}
          />
        )}

        {phase === 'rate' && (
          <form onSubmit={handleSubmitRating} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}><Star size={16} /> Post-Session Rating & Feedback</h2>
            <select className="form-input" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <input type="text" required className="form-input" placeholder="Skills learned in this session *" value={skillsLearned} onChange={(e) => setSkillsLearned(e.target.value)} />
            <textarea rows={3} required className="form-input" placeholder="Written feedback *" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            <input type="text" className="form-input" placeholder="Suggestions for next session" value={nextSuggestions} onChange={(e) => setNextSuggestions(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm">Save Rating & Complete Session</button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
