'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell, Bookmark, BookOpen, Briefcase, Flag, Heart, Image as ImageIcon,
  MessageCircle, Send, Share2, UserCheck, UserPlus, Zap,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { DemoBadge } from '@/components/ui/DemoBadge';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { relativeTime } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import type { PostDTO } from '@/types/platform';

interface PersonCard {
  userId: string;
  name: string;
  headline: string;
  intro: string;
  skills: string[];
  isFollowing: boolean;
  connectionStatus: string;
}

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [peopleToConnect, setPeopleToConnect] = useState<PersonCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  // Composer state
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'connections'>('public');
  const [feedFilter, setFeedFilter] = useState<string>('latest');
  const [externalUrl, setExternalUrl] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [posting, setPosting] = useState(false);

  // Comment input per post
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [postsRes, netRes] = await Promise.all([
        apiFetch<{ items: PostDTO[] }>(`/api/posts?filter=${encodeURIComponent(feedFilter)}`),
        apiFetch<{ peopleToConnect: PersonCard[] }>('/api/social/network'),
      ]);
      setPosts(postsRes.data.items);
      setPeopleToConnect(netRes.data.peopleToConnect);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [feedFilter]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', content.trim());
      formData.append('category', category);
      formData.append('visibility', visibility);
      if (externalUrl.trim()) formData.append('externalUrl', externalUrl.trim());
      if (hashtags.trim()) formData.append('hashtags', hashtags.trim());
      for (const file of mediaFiles) {
        formData.append('media', file);
      }
      const res = await fetch('/api/posts', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message ?? 'Failed to publish post.');
      }
      setContent('');
      setExternalUrl('');
      setHashtags('');
      setMediaFiles([]);
      setNotice({ type: 'success', message: 'Post published!' });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setPosting(false);
    }
  };

  const handleInteract = async (postId: string, action: 'like' | 'save' | 'share' | 'comment' | 'report') => {
    try {
      const reason = action === 'report' ? window.prompt('Reason for reporting this post?') ?? '' : undefined;
      if (action === 'report' && !reason?.trim()) return;
      await apiPost(`/api/posts/${postId}/interact`, {
        action,
        body: action === 'comment' ? commentMap[postId] : undefined,
        reason,
      });
      if (action === 'comment') setCommentMap((m) => ({ ...m, [postId]: '' }));
      if (action === 'report') setNotice({ type: 'success', message: 'Report submitted for moderation.' });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleFollow = async (targetUserId: string) => {
    try {
      await apiPost('/api/social/follow', { targetUserId });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleConnect = async (targetUserId: string) => {
    try {
      await apiPost('/api/social/connect', { targetUserId, action: 'send' });
      setNotice({ type: 'success', message: 'Connection request sent!' });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: '24px var(--space-6)', display: 'grid', gridTemplateColumns: '250px minmax(0, 1fr) 300px', gap: 20, alignItems: 'start' }}>
        {/* LEFT SIDEBAR */}
        <aside className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {user ? (
            <>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{user.name}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{user.headline ?? user.email}</div>
              </div>
              <div style={{ fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>Profile completion</span>
                  <strong>{user.profileStrength}%</strong>
                </div>
                <div className="progress-bar"><div className="progress-fill progress-teal" style={{ width: `${user.profileStrength}%` }} /></div>
              </div>
            </>
          ) : (
            <Link href={ROUTES.login} className="btn btn-primary btn-sm">Sign in to AUREN</Link>
          )}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
            {[
              { href: '/learn', label: 'My Learning', icon: <BookOpen size={14} /> },
              { href: '/skills', label: 'My Skills & Swaps', icon: <Zap size={14} /> },
              { href: '/work', label: 'My Workspaces', icon: <Briefcase size={14} /> },
              { href: '/notifications', label: 'Notifications', icon: <Bell size={14} /> },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}>
                {item.icon} {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* CENTER — GLOBAL FEED */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />

          {user && (
            <form onSubmit={handleCreatePost} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <textarea
                rows={3}
                required
                className="form-input"
                placeholder="Share a professional update, learning milestone, course release, or skill insight…"
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input type="url" className="form-input" placeholder="External URL (optional)" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
                <input type="text" className="form-input" placeholder="Hashtags (e.g. react, ai)" value={hashtags} onChange={(e) => setHashtags(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <ImageIcon size={13} /> Media ({mediaFiles.length})
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      hidden
                      onChange={(e) => setMediaFiles(Array.from(e.target.files ?? []))}
                    />
                  </label>
                  <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}>
                    <option value="general">General</option>
                    <option value="learning">Learning</option>
                    <option value="skills">Skills</option>
                    <option value="workspace">Workspace Update</option>
                    <option value="achievement">Achievement</option>
                  </select>
                  <select className="form-input" value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'followers' | 'connections')} style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}>
                    <option value="public">Public</option>
                    <option value="followers">Followers only</option>
                    <option value="connections">Connections only</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={posting}>
                  <Send size={13} /> {posting ? 'Posting…' : 'Publish'}
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {[
              { id: 'latest', label: 'Latest' },
              { id: 'popular', label: 'Popular' },
              { id: 'following', label: 'Following' },
              { id: 'connections', label: 'Connections' },
              { id: 'learning', label: 'Learning' },
              { id: 'webinars', label: 'Webinars' },
              { id: 'courses', label: 'Courses' },
              { id: 'updates', label: 'Professional Updates' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${feedFilter === f.id ? 'chip-active' : ''}`}
                style={{
                  cursor: 'pointer',
                  fontWeight: feedFilter === f.id ? 700 : 500,
                  background: feedFilter === f.id ? 'var(--color-primary, #3B3F9E)' : undefined,
                  color: feedFilter === f.id ? '#fff' : undefined,
                }}
                onClick={() => setFeedFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading feed…</div>
          ) : posts.length === 0 ? (
            <div className="card" style={{ padding: 40, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>
              No posts match this filter yet.
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Link href={ROUTES.profile(post.author.id)} style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text)', textDecoration: 'none' }}>
                        {post.author.name}
                      </Link>
                      <DemoBadge show={Boolean(post.isDemo || post.author.isDemo)} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                      {post.author.headline ?? 'AUREN Member'} · {relativeTime(post.createdAt)} · <span className="badge badge-neutral">{post.visibility}</span>
                    </div>
                  </div>
                  {user && user.id !== post.author.id && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleFollow(post.author.id)}>
                      {post.isFollowingAuthor ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                <Link href={`/home/post/${post.id}`} style={{ display: 'block', marginTop: 10, fontSize: 14, lineHeight: 1.6, color: 'var(--color-text)', textDecoration: 'none', whiteSpace: 'pre-wrap' }}>
                  {post.content}
                </Link>

                {post.externalUrl && (
                  <a href={post.externalUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 8, fontSize: 12, color: 'var(--color-primary)' }}>
                    {post.externalUrl}
                  </a>
                )}

                {post.media.map((m, idx) =>
                  m.kind === 'video' ? (
                    <video key={idx} src={m.url} controls style={{ width: '100%', borderRadius: 10, marginTop: 10, maxHeight: 320 }} />
                  ) : (
                    <img key={idx} src={m.url} alt={m.name} style={{ width: '100%', borderRadius: 10, marginTop: 10, maxHeight: 360, objectFit: 'cover' }} />
                  ),
                )}

                {post.hashtags.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    {post.hashtags.map((h) => <span key={h} className="chip" style={{ fontSize: 11 }}>#{h}</span>)}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
                  <button type="button" className={`btn btn-ghost btn-sm ${post.isLiked ? 'btn-saffron' : ''}`} onClick={() => void handleInteract(post.id, 'like')}>
                    <Heart size={13} /> {post.likeCount}
                  </button>
                  <Link href={`/home/post/${post.id}`} className="btn btn-ghost btn-sm">
                    <MessageCircle size={13} /> {post.commentCount}
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleInteract(post.id, 'share')}>
                    <Share2 size={13} /> {post.shareCount}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleInteract(post.id, 'save')}>
                    <Bookmark size={13} /> {post.isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleInteract(post.id, 'report')}>
                    <Flag size={13} /> Report
                  </button>
                </div>

                {user && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Write a comment…"
                      value={commentMap[post.id] ?? ''}
                      onChange={(e) => setCommentMap((m) => ({ ...m, [post.id]: e.target.value }))}
                      style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                    />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleInteract(post.id, 'comment')}>
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </main>

        {/* RIGHT SIDEBAR — PEOPLE TO CONNECT */}
        <aside className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800 }}>People to Connect</h3>
          {peopleToConnect.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No recommendations yet.</p>
          ) : (
            peopleToConnect.map((p) => (
              <div key={p.userId} style={{ padding: 10, borderRadius: 10, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                <Link href={ROUTES.profile(p.userId)} style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-text)', textDecoration: 'none' }}>
                  {p.name}
                </Link>
                <div style={{ color: 'var(--color-text-muted)', marginTop: 2 }}>{p.headline}</div>
                {p.skills.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                    {p.skills.map((s) => <span key={s} className="chip" style={{ fontSize: 10 }}>{s}</span>)}
                  </div>
                )}
                {user && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleFollow(p.userId)}>
                      {p.isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" disabled={p.connectionStatus !== 'none'} onClick={() => void handleConnect(p.userId)}>
                      {p.connectionStatus === 'connected' ? <><UserCheck size={12} /> Connected</> : p.connectionStatus === 'pending_sent' ? 'Pending' : <><UserPlus size={12} /> Connect</>}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </aside>
      </div>
    </AppShell>
  );
}
