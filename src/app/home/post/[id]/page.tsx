'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Heart, MessageCircle, Send } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { relativeTime } from '@/lib/format';
import type { PostDTO } from '@/types/platform';

interface PostDetailPayload {
  post: PostDTO;
  comments: Array<{
    id: string;
    parentId?: string;
    body: string;
    author: { id: string; name: string; headline?: string };
    createdAt: string;
  }>;
}

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<PostDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [commentText, setCommentText] = useState('');

  const loadPost = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<PostDetailPayload>(`/api/posts/${id}`);
      setData(res.data);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) void loadPost();
  }, [user, loadPost]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await apiPost(`/api/posts/${id}/interact`, { action: 'comment', body: commentText.trim() });
      setCommentText('');
      await loadPost();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleLike = async () => {
    try {
      await apiPost(`/api/posts/${id}/interact`, { action: 'like' });
      await loadPost();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  return (
    <AuthGuard title="Sign in to view this post" description="Community posts, discussions, and comments are only accessible to signed-in Growly members.">
      <AppShell>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px var(--space-6)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Link href="/home" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
          <ArrowLeft size={14} /> Back to Home Feed
        </Link>

        <Notice notice={notice} onDismiss={() => setNotice(null)} />

        {loading ? (
          <div className="card" style={{ padding: 36, textAlign: 'center' }}>Loading post…</div>
        ) : !data ? (
          <div className="card" style={{ padding: 36, textAlign: 'center' }}>
            <p style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>
              This post could not be loaded (or is restricted to followers of the author).
            </p>
          </div>
        ) : (
          <>
            <div className="card" style={{ padding: 22 }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{data.post.author.name}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                {relativeTime(data.post.createdAt)} · {data.post.visibility}
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.7, marginTop: 12, whiteSpace: 'pre-wrap' }}>{data.post.content}</p>
              {data.post.media.map((m, idx) =>
                m.kind === 'video' ? (
                  <video key={idx} src={m.url} controls style={{ width: '100%', borderRadius: 10, marginTop: 12 }} />
                ) : (
                  <img key={idx} src={m.url} alt={m.name} style={{ width: '100%', borderRadius: 10, marginTop: 12 }} />
                ),
              )}
              <div style={{ display: 'flex', gap: 12, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleLike()}>
                  <Heart size={13} /> {data.post.likeCount}
                </button>
                <span className="btn btn-ghost btn-sm"><MessageCircle size={13} /> {data.comments.length}</span>
              </div>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Comments ({data.comments.length})</h2>
              {user && (
                <form onSubmit={handleComment} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  <input type="text" className="form-input" placeholder="Write a reply…" value={commentText} onChange={(e) => setCommentText(e.target.value)} style={{ flex: 1 }} />
                  <button type="submit" className="btn btn-primary btn-sm"><Send size={13} /> Reply</button>
                </form>
              )}
              {data.comments.map((c) => (
                <div key={c.id} style={{ padding: '10px 0', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
                  <strong>{c.author.name}</strong> <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>· {relativeTime(c.createdAt)}</span>
                  <div style={{ marginTop: 4 }}>{c.body}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
    </AuthGuard>
  );
}
