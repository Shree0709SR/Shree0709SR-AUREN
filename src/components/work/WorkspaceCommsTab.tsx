'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Megaphone, MessageSquare, Pin, Plus, Send, Trash2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { apiDelete, apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { relativeTime } from '@/lib/format';
import type { AnnouncementDTO, CommentDTO, DiscussionDTO, PollDTO } from '@/types/work';

interface Props {
  workspaceId: string;
  canPostAnnouncements: boolean;
  canComment: boolean;
  onNotice: (type: 'success' | 'error', message: string) => void;
}

export default function WorkspaceCommsTab({
  workspaceId,
  canPostAnnouncements,
  canComment,
  onNotice,
}: Props) {
  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionDTO[]>([]);
  const [polls, setPolls] = useState<PollDTO[]>([]);
  const [selectedDiscussion, setSelectedDiscussion] = useState<DiscussionDTO | null>(null);
  const [replies, setReplies] = useState<CommentDTO[]>([]);
  const [replyBody, setReplyBody] = useState('');

  // Announcement form
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({ title: '', body: '', pinned: false });

  // Discussion form
  const [showDiscModal, setShowDiscModal] = useState(false);
  const [discForm, setDiscForm] = useState({ title: '', channel: 'general' });

  // Poll form
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);

  const loadAll = useCallback(async () => {
    try {
      const [annRes, discRes, pollRes] = await Promise.all([
        apiFetch<{ items: AnnouncementDTO[] }>(`/api/workspaces/${workspaceId}/announcements`),
        apiFetch<{ items: DiscussionDTO[] }>(`/api/workspaces/${workspaceId}/discussions`),
        apiFetch<{ items: PollDTO[] }>(`/api/workspaces/${workspaceId}/polls`),
      ]);
      setAnnouncements(annRes.data.items);
      setDiscussions(discRes.data.items);
      setPolls(pollRes.data.items);
      if (!selectedDiscussion && discRes.data.items[0]) {
        setSelectedDiscussion(discRes.data.items[0]);
      }
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  }, [workspaceId, selectedDiscussion, onNotice]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadReplies = useCallback(async (discussionId: string) => {
    try {
      const { data } = await apiFetch<{ items: CommentDTO[] }>(`/api/discussions/${discussionId}/comments`);
      setReplies(data.items);
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  }, [onNotice]);

  useEffect(() => {
    if (selectedDiscussion) {
      void loadReplies(selectedDiscussion.id);
    } else {
      setReplies([]);
    }
  }, [selectedDiscussion, loadReplies]);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost(`/api/workspaces/${workspaceId}/announcements`, annForm);
      setShowAnnModal(false);
      setAnnForm({ title: '', body: '', pinned: false });
      onNotice('success', 'Announcement published.');
      await loadAll();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleTogglePin = async (ann: AnnouncementDTO) => {
    try {
      await apiPatch(`/api/announcements/${ann.id}`, { pinned: !ann.pinned });
      await loadAll();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await apiDelete(`/api/announcements/${id}`);
      await loadAll();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleCreateDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await apiPost<{ discussion: DiscussionDTO }>(`/api/workspaces/${workspaceId}/discussions`, discForm);
      setShowDiscModal(false);
      setDiscForm({ title: '', channel: 'general' });
      setSelectedDiscussion(data.discussion);
      onNotice('success', 'Discussion thread created.');
      await loadAll();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDiscussion || !replyBody.trim()) return;
    try {
      const { data } = await apiPost<{ comment: CommentDTO }>(`/api/discussions/${selectedDiscussion.id}/comments`, {
        body: replyBody.trim(),
      });
      setReplies((prev) => [...prev, data.comment]);
      setReplyBody('');
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pollOptions.map((o) => o.trim()).filter(Boolean).map((label) => ({ label }));
    if (cleaned.length < 2) {
      onNotice('error', 'Provide at least 2 poll options.');
      return;
    }
    try {
      await apiPost(`/api/workspaces/${workspaceId}/polls`, {
        question: pollQuestion.trim(),
        options: cleaned,
      });
      setShowPollModal(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      onNotice('success', 'Decision poll created.');
      await loadAll();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      const { data } = await apiPost<{ poll: PollDTO }>(`/api/polls/${pollId}/vote`, { optionId });
      setPolls((prev) => prev.map((p) => (p.id === pollId ? data.poll : p)));
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Announcements */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Megaphone size={16} style={{ color: 'var(--color-saffron)' }} /> Announcements ({announcements.length})
          </h3>
          {canPostAnnouncements && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAnnModal(true)}>
              <Plus size={14} /> New Announcement
            </button>
          )}
        </div>
        {announcements.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No announcements yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {announcements.map((a) => (
              <div key={a.id} style={{ padding: 14, borderRadius: 10, background: 'var(--color-bg-secondary)', borderLeft: a.pinned ? '3px solid var(--color-saffron)' : undefined }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {a.pinned && <span className="badge badge-saffron" style={{ marginRight: 8 }}>Pinned</span>}
                    {a.title}
                  </div>
                  {canPostAnnouncements && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleTogglePin(a)} title="Pin/Unpin"><Pin size={13} /></button>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} onClick={() => void handleDeleteAnnouncement(a.id)} title="Delete"><Trash2 size={13} /></button>
                    </div>
                  )}
                </div>
                <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 6 }}>{a.body}</p>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 6 }}>
                  {a.author.name} · {relativeTime(a.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Discussions */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={16} style={{ color: 'var(--color-primary)' }} /> Discussions
            </h3>
            <p style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Database-persisted team messaging with @mentions (refresh or send to sync).</p>
          </div>
          {canComment && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowDiscModal(true)}>
              <Plus size={14} /> New Thread
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16, minHeight: 280 }}>
          <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {discussions.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No discussion threads yet.</p>
            ) : (
              discussions.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDiscussion(d)}
                  style={{
                    textAlign: 'left',
                    padding: 10,
                    borderRadius: 8,
                    border: 'none',
                    cursor: 'pointer',
                    background: selectedDiscussion?.id === d.id ? 'var(--color-primary-subtle)' : 'var(--color-bg-secondary)',
                    color: 'var(--color-text)',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--color-primary)', fontWeight: 700 }}>#{d.channel}</div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{d.title}</div>
                </button>
              ))
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            {!selectedDiscussion ? (
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Select or create a thread to start discussing.</p>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                  {replies.length === 0 ? (
                    <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No messages in this thread yet.</p>
                  ) : (
                    replies.map((r) => (
                      <div key={r.id} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                          <strong>{r.author.name}</strong>
                          <span style={{ color: 'var(--color-text-muted)' }}>{relativeTime(r.createdAt)}</span>
                        </div>
                        <div>{r.body}</div>
                      </div>
                    ))
                  )}
                </div>
                {canComment && (
                  <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder={`Message #${selectedDiscussion.channel} (use @name to mention)…`}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="btn btn-primary btn-sm"><Send size={13} /> Send</button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Decision Polls */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={16} style={{ color: 'var(--color-teal)' }} /> Decision Polls ({polls.length})
          </h3>
          {canComment && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowPollModal(true)}>
              <Plus size={14} /> New Poll
            </button>
          )}
        </div>
        {polls.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No decision polls yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {polls.map((poll) => (
              <div key={poll.id} style={{ padding: 14, borderRadius: 10, background: 'var(--color-bg-secondary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className={`badge ${poll.status === 'open' ? 'badge-teal' : 'badge-neutral'}`}>{poll.status}</span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{poll.totalVotes} votes</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>{poll.question}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {poll.options.map((opt) => {
                    const pct = poll.totalVotes ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={poll.status !== 'open' || !canComment}
                        onClick={() => void handleVote(poll.id, opt.id)}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: opt.myVote ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
                          background: opt.myVote ? 'var(--color-primary-subtle)' : 'var(--color-bg-elevated)',
                          cursor: poll.status === 'open' && canComment ? 'pointer' : 'default',
                          color: 'var(--color-text)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                          <span>{opt.label}</span>
                          <span>{pct}% ({opt.votes})</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <Modal open={showAnnModal} title="Post Announcement" onClose={() => setShowAnnModal(false)}>
        <form onSubmit={handleCreateAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required minLength={2} className="form-input" placeholder="Announcement title" value={annForm.title} onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))} />
          <textarea rows={4} required className="form-input" placeholder="Announcement details…" value={annForm.body} onChange={(e) => setAnnForm((f) => ({ ...f, body: e.target.value }))} />
          <label className="form-checkbox">
            <input type="checkbox" checked={annForm.pinned} onChange={(e) => setAnnForm((f) => ({ ...f, pinned: e.target.checked }))} />
            <span>Pin to top of announcements</span>
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAnnModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Publish</button>
          </div>
        </form>
      </Modal>

      <Modal open={showDiscModal} title="Start Discussion Thread" onClose={() => setShowDiscModal(false)}>
        <form onSubmit={handleCreateDiscussion} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required minLength={2} className="form-input" placeholder="Thread topic" value={discForm.title} onChange={(e) => setDiscForm((f) => ({ ...f, title: e.target.value }))} />
          <select className="form-input" value={discForm.channel} onChange={(e) => setDiscForm((f) => ({ ...f, channel: e.target.value }))}>
            <option value="general">#general</option>
            <option value="dev-updates">#dev-updates</option>
            <option value="design">#design</option>
            <option value="announcements">#announcements</option>
          </select>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowDiscModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Create Thread</button>
          </div>
        </form>
      </Modal>

      <Modal open={showPollModal} title="Create Decision Poll" onClose={() => setShowPollModal(false)}>
        <form onSubmit={handleCreatePoll} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required minLength={4} className="form-input" placeholder="Question to decide…" value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} />
          {pollOptions.map((opt, idx) => (
            <input
              key={idx}
              type="text"
              required={idx < 2}
              className="form-input"
              placeholder={`Option ${idx + 1}`}
              value={opt}
              onChange={(e) => setPollOptions((prev) => prev.map((o, i) => (i === idx ? e.target.value : o)))}
            />
          ))}
          {pollOptions.length < 6 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPollOptions((p) => [...p, ''])}>
              + Add option
            </button>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowPollModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Create Poll</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
