'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Calendar, Check, Clock, Play, X } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';
import type { SkillSwapDTO, SwapSessionDTO } from '@/types/platform';

export default function SwapDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [swap, setSwap] = useState<SkillSwapDTO | null>(null);
  const [sessions, setSessions] = useState<SwapSessionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const [startsAt, setStartsAt] = useState('');
  const [durationMins, setDurationMins] = useState(60);
  const [recurrence, setRecurrence] = useState<'one_time' | 'daily' | 'weekly'>('one_time');
  const [notes, setNotes] = useState('');

  const loadSwap = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiFetch<{ swap: SkillSwapDTO; sessions: SwapSessionDTO[] }>(`/api/skills/swaps/${id}`);
      setSwap(data.swap);
      setSessions(data.sessions);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) void loadSwap();
  }, [user, loadSwap]);

  const handleProposeSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startsAt) return;
    try {
      const start = new Date(startsAt);
      const end = new Date(start.getTime() + durationMins * 60000);
      await apiPost(`/api/skills/swaps/${id}`, {
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        recurrence,
        notes: notes || undefined,
      });
      setStartsAt('');
      setNotes('');
      setNotice({ type: 'success', message: 'Session proposed! Waiting for partner confirmation.' });
      await loadSwap();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleSessionAction = async (sessionId: string, action: 'confirm' | 'cancel') => {
    try {
      await apiPatch(`/api/skills/sessions/${sessionId}`, { action });
      setNotice({ type: 'success', message: `Session ${action}ed.` });
      await loadSwap();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleCompleteSwap = async () => {
    try {
      const { data } = await apiPatch<{ status: string }>(`/api/skills/swaps/${id}`, { action: 'confirm_complete' });
      setNotice({
        type: 'success',
        message: data.status === 'completed'
          ? 'Swap completed by both participants! Active swap slot released.'
          : 'Completion confirmed on your side. Waiting for partner confirmation.',
      });
      await loadSwap();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  if (!user) {
    return (
      <AuthGuard title="Sign in to view your skill swap" description="Your active skill swaps and scheduled sessions are private to participants.">
        <></>
      </AuthGuard>
    );
  }

  if (loading) {
    return (
      <AppShell>
        <div style={{ maxWidth: 920, margin: '24px auto', padding: 24 }} className="card">Loading skill swap…</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div style={{ maxWidth: 920, margin: '0 auto', padding: '24px var(--space-6)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Link href="/skills" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
          <ArrowLeft size={14} /> Back to Skills
        </Link>
        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {swap && (
          <>
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className={`badge ${swap.status === 'active' ? 'badge-teal' : 'badge-neutral'}`}>{swap.status}</span>
                  <h1 style={{ fontSize: 22, fontWeight: 800, marginTop: 8 }}>Swap with {swap.partner.name}</h1>
                  <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                    You teach <strong>{swap.myTeachSkill}</strong> ↔ You learn <strong>{swap.myLearnSkill}</strong> ({swap.format})
                  </p>
                </div>
                {swap.status === 'active' && (
                  <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleCompleteSwap()}>
                    <Check size={14} /> Confirm Swap Complete ({swap.completionConfirmedBy.length}/2)
                  </button>
                )}
              </div>
            </div>

            {swap.status === 'active' && (
              <form onSubmit={handleProposeSession} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 style={{ fontSize: 16, fontWeight: 800 }}><Calendar size={16} /> Schedule a Session</h2>
                <div className="responsive-grid-3">
                  <input type="datetime-local" required className="form-input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                  <input type="number" min={15} max={180} className="form-input" value={durationMins} onChange={(e) => setDurationMins(Number(e.target.value))} />
                  <select className="form-input" value={recurrence} onChange={(e) => setRecurrence(e.target.value as typeof recurrence)}>
                    <option value="one_time">One-time</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
                <input type="text" className="form-input" placeholder="Session agenda / notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
                <div>
                  <button type="submit" className="btn btn-primary btn-sm">Propose Session Time</button>
                </div>
              </form>
            )}

            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Sessions ({sessions.length})</h2>
              {sessions.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No sessions scheduled yet.</p>
              ) : (
                sessions.map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: '1px solid var(--color-border)', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {formatDate(s.startsAt, true)} <span className="badge badge-neutral" style={{ marginLeft: 8 }}>{s.status}</span>
                      </div>
                      {s.notes && <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{s.notes}</div>}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {s.status === 'proposed' && s.proposerId !== user?.id && (
                        <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleSessionAction(s.id, 'confirm')}>
                          <Check size={13} /> Confirm
                        </button>
                      )}
                      {s.status === 'confirmed' && (
                        <Link href={`/skills/session/${s.id}`} className="btn btn-primary btn-sm">
                          {s.canJoinNow ? <><Play size={13} /> Join Session</> : <><Clock size={13} /> Open Countdown</>}
                        </Link>
                      )}
                      {(s.status === 'proposed' || s.status === 'confirmed') && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleSessionAction(s.id, 'cancel')}>
                          <X size={13} /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
