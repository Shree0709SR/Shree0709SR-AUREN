'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell, Bookmark, BookOpen, Briefcase, Flag, Heart, Image as ImageIcon,
  MessageCircle, Plus, Search, Send, Share2, UserCheck, UserPlus, Users, X, Zap, Calendar
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { GuestGateModal } from '@/components/ui/GuestGateModal';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, extractErrorMessage } from '@/lib/apiClient';
import { relativeTime } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import type { PostDTO } from '@/types/platform';

interface PersonCard {
  userId: string;
  name: string;
  avatar?: string;
  headline: string;
  intro: string;
  skills: string[];
  sharedInterests?: string[];
  isDemo?: boolean;
  isFollowing: boolean;
  connectionStatus: string;
}

interface HomeSummary {
  profile: { completionScore: number };
  network: {
    connectionsCount: number;
    followersCount: number;
    followingCount: number;
    pendingRequestsCount: number;
    acceptedConnections: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
  };
  learning: {
    enrolledCoursesCount: number;
    upcomingWebinarsCount: number;
    averageProgress: number;
  };
  skills: {
    skillsOfferedCount: number;
    skillsWantedCount: number;
    activeSwapsCount: number;
    pendingSwapRequestsCount: number;
    exchangeEnabled: boolean;
    isExchangeReady: boolean;
  };
  workspace: {
    activeWorkspacesCount: number;
    assignedTasksCount: number;
    upcomingDeadlinesCount: number;
  };
}

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [peopleToConnect, setPeopleToConnect] = useState<PersonCard[]>([]);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [gateAction, setGateAction] = useState<string | null>(null);

  // People search & Network Modal
  const [peopleQuery, setPeopleQuery] = useState('');
  const [peopleSearching, setPeopleSearching] = useState(false);
  const [networkLists, setNetworkLists] = useState<{
    followers: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
    following: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
    connections: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
    pendingRequests: Array<{ userId: string; name: string; headline?: string; avatar?: string }>;
  }>({ followers: [], following: [], connections: [], pendingRequests: [] });
  const [networkTab, setNetworkTab] = useState<'connections' | 'followers' | 'following' | 'pending' | null>(null);

  // Compact Create Post Modal
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'connections' | 'private'>('public');
  const [feedFilter, setFeedFilter] = useState<string>('latest');
  const [externalUrl, setExternalUrl] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [posting, setPosting] = useState(false);

  // Comments
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  // Internal Share Modal
  const [shareTargetPost, setShareTargetPost] = useState<PostDTO | null>(null);
  const [shareSearch, setShareSearch] = useState('');
  const [shareRecipients, setShareRecipients] = useState<string[]>([]);
  const [shareMessage, setShareMessage] = useState('');
  const [sharing, setSharing] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [postsRes, netRes, sumRes] = await Promise.all([
        apiFetch<{ items: PostDTO[] }>(`/api/posts?filter=${encodeURIComponent(feedFilter)}`),
        apiFetch<{
          peopleToConnect: PersonCard[];
          followers: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
          following: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
          connections: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
          pendingRequests: Array<{ userId: string; name: string; headline?: string; avatar?: string }>;
        }>(`/api/social/network?q=${encodeURIComponent(peopleQuery)}&limit=5`),
        apiFetch<{ summary: HomeSummary | null }>('/api/home/summary'),
      ]);
      setPosts(postsRes.data.items);
      setPeopleToConnect(netRes.data.peopleToConnect);
      setNetworkLists({
        followers: netRes.data.followers ?? [],
        following: netRes.data.following ?? [],
        connections: netRes.data.connections ?? [],
        pendingRequests: netRes.data.pendingRequests ?? [],
      });
      setSummary(sumRes.data.summary);
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [feedFilter, peopleQuery]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const handleSearchPeople = async (query: string) => {
    setPeopleQuery(query);
    setPeopleSearching(true);
    try {
      const netRes = await apiFetch<{ peopleToConnect: PersonCard[] }>(
        `/api/social/network?q=${encodeURIComponent(query)}&limit=8`
      );
      setPeopleToConnect(netRes.data.peopleToConnect);
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setPeopleSearching(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { setGateAction('publish posts'); return; }
    if (!content.trim()) return;
    setPosting(true);
    try {
      const formData = new FormData();
      if (title.trim()) formData.append('title', title.trim());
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
        throw new Error(extractErrorMessage(json, 'Failed to publish post.'));
      }
      setTitle('');
      setContent('');
      setExternalUrl('');
      setHashtags('');
      setMediaFiles([]);
      setShowComposer(false);
      setNotice({ type: 'success', message: 'Post published!' });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setPosting(false);
    }
  };

  const handleLikeOptimistic = async (post: PostDTO) => {
    if (!user) { setGateAction('like posts'); return; }
    const nextLiked = !post.isLiked;
    const prevState = posts;
    setPosts((curr) =>
      curr.map((p) =>
        p.id === post.id
          ? { ...p, isLiked: nextLiked, likeCount: Math.max(0, p.likeCount + (nextLiked ? 1 : -1)) }
          : p
      )
    );
    try {
      const res = await apiPost<{ liked: boolean; likeCount: number }>(`/api/posts/${post.id}/interact`, {
        action: 'like',
      });
      setPosts((curr) =>
        curr.map((p) =>
          p.id === post.id ? { ...p, isLiked: res.data.liked, likeCount: res.data.likeCount } : p
        )
      );
    } catch (err) {
      setPosts(prevState);
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleInteract = async (postId: string, action: 'save' | 'comment' | 'report') => {
    if (!user) { setGateAction(`${action} posts`); return; }
    try {
      const reason = action === 'report' ? window.prompt('Reason for reporting this post?') ?? '' : undefined;
      if (action === 'report' && !reason?.trim()) return;
      if (action === 'comment' && !commentMap[postId]?.trim()) return;
      await apiPost(`/api/posts/${postId}/interact`, {
        action,
        body: action === 'comment' ? commentMap[postId] : undefined,
        reason,
      });
      if (action === 'comment') setCommentMap((m) => ({ ...m, [postId]: '' }));
      if (action === 'report') setNotice({ type: 'success', message: 'Report submitted for moderation.' });
      if (action === 'save') setNotice({ type: 'success', message: 'Saved collection updated.' });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleInternalShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareTargetPost || shareRecipients.length === 0) return;
    setSharing(true);
    try {
      const res = await apiPost<{ sharedToCount: number; shareCount: number }>(
        `/api/posts/${shareTargetPost.id}/share`,
        {
          recipientIds: shareRecipients,
          message: shareMessage.trim() || undefined,
        }
      );
      setPosts((curr) =>
        curr.map((p) => (p.id === shareTargetPost.id ? { ...p, shareCount: res.data.shareCount } : p))
      );
      setShareTargetPost(null);
      setShareRecipients([]);
      setShareMessage('');
      setNotice({
        type: 'success',
        message: `Shared post with ${res.data.sharedToCount} connection${res.data.sharedToCount > 1 ? 's' : ''}!`,
      });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setSharing(false);
    }
  };

  const handleFollow = async (targetUserId: string) => {
    if (!user) { setGateAction('follow users'); return; }
    try {
      await apiPost('/api/social/follow', { targetUserId });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleConnect = async (targetUserId: string, status: string) => {
    if (!user) { setGateAction('connect with users'); return; }
    try {
      const action = status === 'pending_received' ? 'accept' : status === 'pending_sent' ? 'cancel' : 'send';
      await apiPost('/api/social/connect', { targetUserId, action });
      setNotice({
        type: 'success',
        message:
          action === 'accept'
            ? 'Connection accepted!'
            : action === 'cancel'
              ? 'Connection request cancelled.'
              : 'Connection request sent!',
      });
      await loadFeed();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const acceptedConnections = summary?.network.acceptedConnections ?? [];
  const filteredSharePeers = acceptedConnections.filter((c) =>
    `${c.name} ${c.headline ?? ''}`.toLowerCase().includes(shareSearch.trim().toLowerCase())
  );

  return (
    <AppShell>
      <GuestGateModal open={Boolean(gateAction)} actionLabel={gateAction || undefined} onClose={() => setGateAction(null)} />

      <div
        style={{
          maxWidth: 'var(--content-max, 1280px)',
          margin: '0 auto',
          padding: '20px var(--space-6, 20px)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* LEFT SIDEBAR — REAL USER ACTIVITY SUMMARY */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {user ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserAvatar userId={user.id} name={user.name} avatar={user.avatar} size={46} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.headline ?? 'Growly Member'}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>Profile completion</span>
                    <strong>{summary?.profile.completionScore ?? user.profileStrength}%</strong>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill progress-teal" style={{ width: `${summary?.profile.completionScore ?? user.profileStrength}%` }} />
                  </div>
                </div>
                <Link href={ROUTES.profile(user.id)} className="btn btn-outline btn-sm btn-full">
                  View My Profile &amp; Activity
                </Link>
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 13, marginBottom: 10 }}>Browsing as Guest. Sign up free to unlock full features.</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link href={ROUTES.login} className="btn btn-outline btn-sm" style={{ flex: 1 }}>Sign in</Link>
                  <Link href={ROUTES.register} className="btn btn-primary btn-sm" style={{ flex: 1 }}>Register</Link>
                </div>
              </div>
            )}
          </div>

          {user && summary && (
            <>
              <div className="card" style={{ padding: 14, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 2 }}>My Network (Click to view)</div>
                <button type="button" onClick={() => setNetworkTab('connections')} style={{ display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                  <span>Connections</span><strong>{summary.network.connectionsCount}</strong>
                </button>
                <button type="button" onClick={() => setNetworkTab('followers')} style={{ display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                  <span>Followers</span><strong>{summary.network.followersCount}</strong>
                </button>
                <button type="button" onClick={() => setNetworkTab('following')} style={{ display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                  <span>Following</span><strong>{summary.network.followingCount}</strong>
                </button>
                <button type="button" onClick={() => setNetworkTab('pending')} style={{ display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                  <span>Pending requests</span><strong>{summary.network.pendingRequestsCount}</strong>
                </button>
              </div>

              <div className="card" style={{ padding: 14, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 2 }}>My Learning &amp; Skills</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Enrolled courses</span><strong>{summary.learning.enrolledCoursesCount}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Upcoming webinars</span><strong>{summary.learning.upcomingWebinarsCount}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Learning progress</span><strong>{summary.learning.averageProgress}%</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Skills offered / wanted</span><strong>{summary.skills.skillsOfferedCount} / {summary.skills.skillsWantedCount}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Active skill swaps</span><strong>{summary.skills.activeSwapsCount}</strong></div>
              </div>

              <div className="card" style={{ padding: 14, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 2 }}>My Workspace</div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Active workspaces</span><strong>{summary.workspace.activeWorkspacesCount}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Assigned tasks</span><strong>{summary.workspace.assignedTasksCount}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Deadlines (7d)</span><strong>{summary.workspace.upcomingDeadlinesCount}</strong></div>
              </div>
            </>
          )}

          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 4 }}>Quick Actions</div>
            {user && (
              <button type="button" className="btn btn-primary btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => setShowComposer(true)}>
                <Plus size={14} /> Create a post
              </button>
            )}
            <Link href="/skills" className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}><Zap size={14} /> Add or swap a skill</Link>
            <Link href="/learn" className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}><BookOpen size={14} /> Explore learning</Link>
            <Link href="/learn/host" className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}><Calendar size={14} /> Host an event</Link>
            <Link href="/work" className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}><Briefcase size={14} /> Open workspace</Link>
            <Link href="/notifications" className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start' }}><Bell size={14} /> Notifications</Link>
          </div>
        </aside>

        {/* CENTER FEED — COMPACT CREATE TRIGGER + RICH POSTS */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 14, gridColumn: 'span 1' }}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />

          {/* Compact Create Post Bar */}
          <div className="card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 200 }}>
              <UserAvatar userId={user?.id} name={user?.name} avatar={user?.avatar} size={36} linkToProfile={Boolean(user)} />
              <button
                type="button"
                onClick={() => (user ? setShowComposer(true) : setGateAction('create a post'))}
                style={{
                  flex: 1,
                  textAlign: 'left',
                  padding: '9px 14px',
                  borderRadius: 999,
                  border: '1px solid var(--color-border, #cbd5e1)',
                  background: 'var(--color-bg-secondary, #f8fafc)',
                  color: 'var(--color-text-muted, #64748b)',
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                Share an update, milestone, skill tip, or webinar…
              </button>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => (user ? setShowComposer(true) : setGateAction('create a post'))}
            >
              <Plus size={15} /> Create Post
            </button>
          </div>

          {/* Feed Filter Pills */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <UserAvatar userId={post.author.id} name={post.author.name} avatar={post.author.avatar} size={40} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Link href={ROUTES.profile(post.author.id)} style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text)', textDecoration: 'none' }}>
                          {post.author.name}
                        </Link>
                        {post.isConnectedAuthor && <span className="badge badge-teal">Connected</span>}
                        {!post.isConnectedAuthor && post.isFollowingAuthor && <span className="badge badge-primary">Following</span>}
                        <DemoBadge show={Boolean(post.isDemo || post.author.isDemo)} />
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                        {post.author.headline ?? 'Growly Member'} · {relativeTime(post.createdAt)} · <span className="badge badge-neutral">{post.visibility}</span>
                      </div>
                    </div>
                  </div>
                  {(!user || user.id !== post.author.id) && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleFollow(post.author.id)}>
                      {post.isFollowingAuthor ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                {post.title && (
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 10, marginBottom: 4 }}>{post.title}</h3>
                )}

                <Link href={`/home/post/${post.id}`} style={{ display: 'block', marginTop: post.title ? 4 : 10, fontSize: 14, lineHeight: 1.6, color: 'var(--color-text)', textDecoration: 'none', whiteSpace: 'pre-wrap' }}>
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
                  )
                )}

                {post.hashtags.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    {post.hashtags.map((h) => <span key={h} className="chip" style={{ fontSize: 11 }}>#{h}</span>)}
                  </div>
                )}

                {/* Actions with Visually Distinct Like State & Internal Share */}
                <div style={{ display: 'flex', gap: 10, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    aria-pressed={post.isLiked}
                    className="btn btn-ghost btn-sm"
                    style={{
                      color: post.isLiked ? '#e11d48' : undefined,
                      background: post.isLiked ? 'rgba(225, 29, 72, 0.1)' : undefined,
                      fontWeight: post.isLiked ? 700 : 500,
                    }}
                    onClick={() => void handleLikeOptimistic(post)}
                  >
                    <Heart size={14} fill={post.isLiked ? '#e11d48' : 'none'} color={post.isLiked ? '#e11d48' : 'currentColor'} />
                    {post.isLiked ? 'Liked' : 'Like'} ({post.likeCount})
                  </button>
                  <Link href={`/home/post/${post.id}`} className="btn btn-ghost btn-sm">
                    <MessageCircle size={14} /> {post.commentCount}
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      if (!user) { setGateAction('share posts internally'); return; }
                      setShareTargetPost(post);
                      setShareRecipients([]);
                      setShareMessage('');
                    }}
                  >
                    <Share2 size={14} /> Share ({post.shareCount})
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: post.isSaved ? 'var(--color-primary, #3B3F9E)' : undefined, fontWeight: post.isSaved ? 700 : 500 }}
                    onClick={() => void handleInteract(post.id, 'save')}
                  >
                    <Bookmark size={14} fill={post.isSaved ? 'currentColor' : 'none'} /> {post.isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleInteract(post.id, 'report')}>
                    <Flag size={14} /> Report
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

        {/* RIGHT SIDEBAR — PEOPLE TO CONNECT WITH SEARCH */}
        <aside className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>People to Connect</h3>
            <Users size={15} style={{ color: 'var(--color-text-muted)' }} />
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              type="search"
              className="form-input"
              placeholder="Search name, React, AI/ML, UI/UX…"
              value={peopleQuery}
              onChange={(e) => void handleSearchPeople(e.target.value)}
              style={{ paddingLeft: 32, fontSize: 12.5 }}
            />
          </div>

          {peopleSearching ? (
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Searching Growly directory…</p>
          ) : peopleToConnect.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No matching professionals found.</p>
          ) : (
            peopleToConnect.map((p) => (
              <div key={p.userId} style={{ padding: 10, borderRadius: 10, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserAvatar userId={p.userId} name={p.name} avatar={p.avatar} size={34} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <Link href={ROUTES.profile(p.userId)} style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-text)', textDecoration: 'none' }}>
                        {p.name}
                      </Link>
                      <DemoBadge show={Boolean(p.isDemo)} />
                    </div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: 11.5 }}>{p.headline}</div>
                  </div>
                </div>
                {p.skills.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
                    {p.skills.map((s) => <span key={s} className="chip" style={{ fontSize: 10 }}>{s}</span>)}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <Link href={ROUTES.profile(p.userId)} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', fontSize: 11 }}>
                    Profile
                  </Link>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleFollow(p.userId)}>
                    {p.isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={p.connectionStatus === 'connected'}
                    onClick={() => void handleConnect(p.userId, p.connectionStatus)}
                  >
                    {p.connectionStatus === 'connected' ? (
                      <><UserCheck size={12} /> Connected</>
                    ) : p.connectionStatus === 'pending_sent' ? (
                      'Cancel Request'
                    ) : p.connectionStatus === 'pending_received' ? (
                      'Accept'
                    ) : (
                      <><UserPlus size={12} /> Connect</>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </aside>
      </div>

      {/* Create Post Modal */}
      {showComposer && user && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
          onClick={() => setShowComposer(false)}
        >
          <form
            onSubmit={handleCreatePost}
            className="card"
            style={{ maxWidth: 560, width: '100%', padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontWeight: 800, fontSize: 17, margin: 0 }}>Create Post</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowComposer(false)}><X size={16} /></button>
            </div>
            <input
              type="text"
              className="form-input"
              placeholder="Title (optional — great for milestones or announcements)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              rows={4}
              required
              className="form-input"
              placeholder="Write your update, learning note, skill insight, or announcement…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input type="url" className="form-input" placeholder="External URL (optional)" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
              <input type="text" className="form-input" placeholder="Hashtags (e.g. react, ai)" value={hashtags} onChange={(e) => setHashtags(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  <ImageIcon size={13} /> Media ({mediaFiles.length})
                  <input type="file" accept="image/*,video/*" multiple hidden onChange={(e) => setMediaFiles(Array.from(e.target.files ?? []))} />
                </label>
                <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}>
                  <option value="general">General</option>
                  <option value="learning">Learning Update</option>
                  <option value="skills">Skill Update</option>
                  <option value="workspace">Project Milestone</option>
                  <option value="course">Course Announcement</option>
                  <option value="webinar">Webinar Announcement</option>
                  <option value="update">Professional Update</option>
                  <option value="achievement">Achievement</option>
                </select>
                <select className="form-input" value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)} style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}>
                  <option value="public">Public</option>
                  <option value="followers">Followers only</option>
                  <option value="connections">Connections only</option>
                  <option value="private">Private (only me)</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={posting}>
                <Send size={13} /> {posting ? 'Publishing…' : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Internal Share Modal */}
      {shareTargetPost && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
          onClick={() => setShareTargetPost(null)}
        >
          <form
            onSubmit={handleInternalShare}
            className="card"
            style={{ maxWidth: 480, width: '100%', padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontWeight: 800, fontSize: 17, margin: 0 }}>Share inside Growly</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShareTargetPost(null)}><X size={16} /></button>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', margin: 0 }}>
              Select one or more accepted connections to send a link to this post via Growly Messages &amp; Notifications.
            </p>
            <input
              type="search"
              className="form-input"
              placeholder="Search your accepted connections…"
              value={shareSearch}
              onChange={(e) => setShareSearch(e.target.value)}
            />
            <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredSharePeers.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)', padding: 10 }}>
                  No accepted connections match your search. Connect with people first to share posts internally.
                </div>
              ) : (
                filteredSharePeers.map((peer) => {
                  const checked = shareRecipients.includes(peer.id);
                  return (
                    <label
                      key={peer.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: checked ? 'rgba(59,63,158,0.1)' : 'var(--color-bg-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setShareRecipients((prev) =>
                            prev.includes(peer.id) ? prev.filter((id) => id !== peer.id) : [...prev, peer.id]
                          )
                        }
                      />
                      <UserAvatar userId={peer.id} name={peer.name} avatar={peer.avatar} size={28} linkToProfile={false} />
                      <div style={{ fontSize: 13 }}>
                        <div style={{ fontWeight: 700 }}>{peer.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{peer.headline}</div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
            <input
              type="text"
              className="form-input"
              placeholder="Add an optional note…"
              value={shareMessage}
              onChange={(e) => setShareMessage(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShareTargetPost(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={sharing || shareRecipients.length === 0}>
                {sharing ? 'Sharing…' : `Share (${shareRecipients.length})`}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* My Network Modal (Connections, Followers, Following, Pending Requests) */}
      {networkTab && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
          onClick={() => setNetworkTab(null)}
        >
          <div className="card" style={{ maxWidth: 500, width: '100%', padding: 22, maxHeight: '80vh', display: 'flex', flexDirection: 'column', gap: 12 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontWeight: 800, fontSize: 17, margin: 0 }}>My Network</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNetworkTab(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {([
                ['connections', `Connections (${networkLists.connections.length})`],
                ['followers', `Followers (${networkLists.followers.length})`],
                ['following', `Following (${networkLists.following.length})`],
                ['pending', `Pending (${networkLists.pendingRequests.length})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`chip ${networkTab === key ? 'chip-active' : ''}`}
                  style={{
                    cursor: 'pointer',
                    background: networkTab === key ? 'var(--color-primary, #3B3F9E)' : undefined,
                    color: networkTab === key ? '#fff' : undefined,
                  }}
                  onClick={() => setNetworkTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {networkTab === 'pending' ? (
                networkLists.pendingRequests.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No pending connection requests.</p>
                ) : (
                  networkLists.pendingRequests.map((req) => (
                    <div key={req.userId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 10, borderRadius: 10, background: 'var(--color-bg-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <UserAvatar userId={req.userId} name={req.name} avatar={req.avatar} size={36} />
                        <div style={{ minWidth: 0 }}>
                          <Link href={ROUTES.profile(req.userId)} style={{ fontWeight: 700, fontSize: 13.5, color: 'inherit', textDecoration: 'none' }} onClick={() => setNetworkTab(null)}>
                            {req.name}
                          </Link>
                          <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>{req.headline || 'Growly Member'}</div>
                        </div>
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleConnect(req.userId, 'pending_received')}>
                        Accept
                      </button>
                    </div>
                  ))
                )
              ) : (
                (networkLists[networkTab] ?? []).length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No members in this list yet.</p>
                ) : (
                  (networkLists[networkTab] ?? []).map((member) => (
                    <div key={member.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 10, borderRadius: 10, background: 'var(--color-bg-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <UserAvatar userId={member.id} name={member.name} avatar={member.avatar} size={36} />
                        <div style={{ minWidth: 0 }}>
                          <Link href={ROUTES.profile(member.id)} style={{ fontWeight: 700, fontSize: 13.5, color: 'inherit', textDecoration: 'none' }} onClick={() => setNetworkTab(null)}>
                            {member.name}
                          </Link>
                          <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>{member.headline || 'Growly Member'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={ROUTES.profile(member.id)} className="btn btn-outline btn-sm" onClick={() => setNetworkTab(null)}>
                          View Profile
                        </Link>
                        {networkTab === 'connections' && (
                          <Link href={`/messages?peerId=${member.id}`} className="btn btn-primary btn-sm" onClick={() => setNetworkTab(null)}>
                            Message
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
