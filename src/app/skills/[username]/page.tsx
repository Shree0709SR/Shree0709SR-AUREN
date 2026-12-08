'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  MapPin, Zap, MessageSquare, UserPlus, Edit2, CheckCircle, Trash2,
  Bookmark, ExternalLink, Heart, MessageCircle, Upload, X, ShieldCheck, Globe, Clock
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { GuestGateModal } from '@/components/ui/GuestGateModal';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { apiDelete, apiFetch, apiPatch, apiPost, extractErrorMessage } from '@/lib/apiClient';
import { formatDate, relativeTime } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

interface ProfileResponse {
  isSelf: boolean;
  user: {
    id: string;
    name: string;
    headline: string;
    city: string;
    avatar?: string;
    isVerified: boolean;
    emailVerified: boolean;
    phoneVerified: boolean;
    isDemo: boolean;
    role: string;
    swapCredits?: number;
    profileStrength: number;
    email?: string;
    phone?: string;
    joinedAt: string;
  };
  profile: {
    about: string;
    currentRole: string;
    education: string;
    skillsOffered: Array<{ name: string; proficiency: string; years?: number }>;
    skillsWanted: string[];
    learningInterests: string[];
    availability: Array<{ day: string; startTime: string; endTime: string }>;
    preferredMethod: string;
    languages: string[];
    portfolioLinks: string[];
    sessionPreferences: string;
    exchangeEnabled: boolean;
    isExchangeReady: boolean;
    completionScore: number;
  } | null;
  social: {
    followerCount: number;
    followingCount: number;
    connectionCount: number;
    isFollowing: boolean;
    connectionStatus: 'none' | 'pending_sent' | 'pending_received' | 'connected';
  };
  activityPosts: Array<{
    id: string;
    title?: string;
    content: string;
    category: string;
    hashtags: string[];
    externalUrl?: string;
    visibility: string;
    status: string;
    isDemo: boolean;
    media: Array<{ url: string; mimeType: string; name: string; kind: 'image' | 'video' }>;
    likeCount: number;
    commentCount: number;
    shareCount: number;
    isLiked: boolean;
    isSaved: boolean;
    createdAt: string;
  }>;
}

interface SavedPostItem {
  saveId: string;
  postId: string | null;
  unavailable: boolean;
  unavailableReason?: string;
  title?: string;
  content?: string;
  category?: string;
  visibility?: string;
  media?: Array<{ url: string; mimeType: string; name: string; kind: 'image' | 'video' }>;
  likeCount?: number;
  commentCount?: number;
  isDemo?: boolean;
  author?: { id: string; name: string; headline?: string; avatar?: string; isDemo?: boolean } | null;
  postUrl?: string;
  createdAt?: string;
  savedAt: string;
}

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const { user: currentUser, refreshUser } = useAuth();
  const profileId = params.username;

  const [data, setData] = useState<ProfileResponse | null>(null);
  const [savedPosts, setSavedPosts] = useState<SavedPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Activity & Posts' | 'About' | 'Skills' | 'Saved'>('Activity & Posts');
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [gateAction, setGateAction] = useState<string | null>(null);

  // Avatar modal state
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [avatarBusy, setAvatarBusy] = useState(false);

  // Edit post modal state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editVisibility, setEditVisibility] = useState<'public' | 'followers' | 'connections' | 'private'>('public');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ProfileResponse>(`/api/users/${profileId}`);
      setData(res.data);
      if (res.data.isSelf) {
        const savedRes = await apiFetch<{ items: SavedPostItem[] }>('/api/posts/saved');
        setSavedPosts(savedRes.data.items);
      } else {
        setSavedPosts([]);
      }
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err, 'Profile not found.') });
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    if (currentUser) void loadProfile();
  }, [currentUser, loadProfile]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleSelectAvatar = (file: File | null) => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile) return;
    setAvatarBusy(true);
    try {
      const fd = new FormData();
      fd.append('avatar', avatarFile);
      const res = await fetch('/api/me/avatar', { method: 'POST', body: fd, credentials: 'same-origin' });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setNotice({ type: 'error', message: extractErrorMessage(json, 'Could not upload picture.') });
        return;
      }
      setShowAvatarModal(false);
      handleSelectAvatar(null);
      await refreshUser();
      await loadProfile();
      setNotice({ type: 'success', message: 'Profile picture updated!' });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true);
    try {
      await apiDelete('/api/me/avatar');
      setShowAvatarModal(false);
      handleSelectAvatar(null);
      await refreshUser();
      await loadProfile();
      setNotice({ type: 'success', message: 'Profile picture removed.' });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser) { setGateAction('follow users'); return; }
    if (!data) return;
    try {
      await apiPost('/api/social/follow', { targetUserId: data.user.id });
      await loadProfile();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleConnectAction = async () => {
    if (!currentUser) { setGateAction('send or accept connection requests'); return; }
    if (!data) return;
    try {
      const status = data.social.connectionStatus;
      if (status === 'none') {
        await apiPost('/api/social/connect', { targetUserId: data.user.id, action: 'request' });
      } else if (status === 'pending_received') {
        await apiPost('/api/social/connect', { targetUserId: data.user.id, action: 'accept' });
      } else if (status === 'pending_sent') {
        await apiPost('/api/social/connect', { targetUserId: data.user.id, action: 'cancel' });
      }
      await loadProfile();
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleSaveEditPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPostId) return;
    try {
      await apiPatch(`/api/posts/${editingPostId}`, {
        title: editTitle.trim(),
        content: editContent.trim(),
        visibility: editVisibility,
      });
      setEditingPostId(null);
      await loadProfile();
      setNotice({ type: 'success', message: 'Post updated.' });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await apiDelete(`/api/posts/${postId}`);
      await loadProfile();
      setNotice({ type: 'success', message: 'Post deleted.' });
    } catch (err) {
      setNotice({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  if (!currentUser) {
    return (
      <AuthGuard title="Sign in to view member profiles" description="Member profiles, skills, posts, and contact options are strictly private to signed-in Growly members.">
        <></>
      </AuthGuard>
    );
  }

  if (loading) {
    return (
      <AppShell>
        <div style={{ maxWidth: 960, margin: '28px auto', padding: 24 }} className="card">Loading profile…</div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <div style={{ maxWidth: 960, margin: '28px auto', padding: 24 }}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          <Link href={ROUTES.home} className="btn btn-outline btn-sm">← Back to Home</Link>
        </div>
      </AppShell>
    );
  }

  const { user, profile, social, activityPosts, isSelf } = data;
  const tabs: Array<'Activity & Posts' | 'About' | 'Skills' | 'Saved'> = isSelf
    ? ['Activity & Posts', 'About', 'Skills', 'Saved']
    : ['Activity & Posts', 'About', 'Skills'];

  return (
    <AppShell>
      <GuestGateModal open={Boolean(gateAction)} actionLabel={gateAction || undefined} onClose={() => setGateAction(null)} />

      <div className={styles.page}>
        <div className={styles.cover}>
          <div className={styles.coverGradient} />
        </div>

        <div className={styles.inner}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />

          <div className={styles.profileHeader}>
            <div className={styles.avatarWrap}>
              <UserAvatar userId={user.id} name={user.name} avatar={user.avatar} size={96} linkToProfile={false} />
              {isSelf && (
                <button
                  type="button"
                  className={styles.editAvatarBtn}
                  title="Update profile picture"
                  onClick={() => setShowAvatarModal(true)}
                >
                  <Edit2 size={13} />
                </button>
              )}
            </div>

            <div className={styles.headerInfo}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 className={styles.name}>{user.name}</h1>
                {user.isVerified && <span className="badge badge-teal"><CheckCircle size={11} /> Verified</span>}
                <DemoBadge show={user.isDemo} />
              </div>
              <p className={styles.headline}>{user.headline}</p>
              <div className={styles.metaRow} style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13, color: 'var(--color-text-muted)', marginTop: 6 }}>
                {user.city && <span><MapPin size={13} /> {user.city}</span>}
                <span><strong>{social.connectionCount}</strong> connections</span>
                <span><strong>{social.followerCount}</strong> followers</span>
                <span><strong>{social.followingCount}</strong> following</span>
                <span>Joined {formatDate(user.joinedAt)}</span>
              </div>
            </div>

            <div className={styles.headerActions} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isSelf ? (
                <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAvatarModal(true)}>
                    <Upload size={14} /> Profile Photo
                  </button>
                  <Link href="/settings" className="btn btn-outline btn-sm">Settings</Link>
                  <Link href={ROUTES.skills} className="btn btn-primary btn-sm">Skill Profile</Link>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleFollowToggle()}>
                    {social.isFollowing ? 'Following' : 'Follow'}
                  </button>
                  {social.connectionStatus === 'connected' ? (
                    <Link href={`/messages?peerId=${user.id}`} className="btn btn-primary btn-sm">
                      <MessageSquare size={14} /> Message
                    </Link>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleConnectAction()}>
                      <UserPlus size={14} />{' '}
                      {social.connectionStatus === 'pending_sent'
                        ? 'Request Sent'
                        : social.connectionStatus === 'pending_received'
                          ? 'Accept Request'
                          : 'Connect'}
                    </button>
                  )}
                  {profile?.exchangeEnabled && profile?.isExchangeReady && (
                    <button
                      type="button"
                      className="btn btn-saffron btn-sm"
                      onClick={() => {
                        if (!currentUser) { setGateAction('request a skill exchange'); return; }
                        router.push(ROUTES.skills);
                      }}
                    >
                      <Zap size={14} /> Request Skill Swap
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Profile Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 20, marginBottom: 16 }}>
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`chip ${activeTab === tab ? 'chip-active' : ''}`}
                style={{
                  cursor: 'pointer',
                  fontWeight: activeTab === tab ? 700 : 500,
                  background: activeTab === tab ? 'var(--color-primary, #3B3F9E)' : undefined,
                  color: activeTab === tab ? '#fff' : undefined,
                }}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
                {tab === 'Activity & Posts' ? ` (${activityPosts.length})` : ''}
                {tab === 'Saved' ? ` (${savedPosts.length})` : ''}
              </button>
            ))}
          </div>

          {activeTab === 'Activity & Posts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {activityPosts.length === 0 ? (
                <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  No visible posts in this profile&apos;s activity history yet.
                </div>
              ) : (
                activityPosts.map((post) => (
                  <div key={post.id} className="card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span className="chip">{post.category}</span>
                        <span className="badge badge-neutral"><Globe size={11} /> {post.visibility}</span>
                        <span className="badge badge-teal">{post.status}</span>
                        <DemoBadge show={post.isDemo} />
                        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{relativeTime(post.createdAt)}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href={`/home/post/${post.id}`} className="btn btn-outline btn-sm">
                          <ExternalLink size={12} /> Open
                        </Link>
                        {isSelf && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setEditingPostId(post.id);
                                setEditTitle(post.title || '');
                                setEditContent(post.content);
                                setEditVisibility(post.visibility as typeof editVisibility);
                              }}
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: '#dc2626' }}
                              onClick={() => void handleDeletePost(post.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {post.title && <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{post.title}</h3>}
                    <p style={{ fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{post.content}</p>
                    {post.media.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {post.media.map((m, idx) =>
                          m.kind === 'video' ? (
                            <video key={idx} src={m.url} controls style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 10 }} />
                          ) : (
                            <img key={idx} src={m.url} alt={m.name} style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 10, objectFit: 'cover' }} />
                          )
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 12.5, color: 'var(--color-text-muted)' }}>
                      <span><Heart size={13} /> {post.likeCount} likes</span>
                      <span><MessageCircle size={13} /> {post.commentCount} comments</span>
                      <span>{post.shareCount} shares</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'About' && (
            <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>About</h3>
                <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                  {profile?.about || 'No bio added yet.'}
                </p>
              </div>
              {profile?.currentRole && (
                <div><strong>Current Role:</strong> {profile.currentRole}</div>
              )}
              {profile?.education && (
                <div><strong>Education:</strong> {profile.education}</div>
              )}
              {isSelf && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
                  <div><ShieldCheck size={14} style={{ display: 'inline' }} /> Email: {user.email} ({user.emailVerified ? 'Verified' : 'Unverified'})</div>
                  <div>Mobile: {user.phone || 'Not added'} ({user.phoneVerified ? 'Verified' : 'Unverified'})</div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'Skills' && (
            <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ fontWeight: 800, fontSize: 16 }}>Skills &amp; Exchange Status</h3>
                <span className={`badge ${profile?.exchangeEnabled && profile?.isExchangeReady ? 'badge-teal' : 'badge-neutral'}`}>
                  {profile?.exchangeEnabled && profile?.isExchangeReady ? 'Opted into Skill Exchange' : 'Not participating in Skill Exchange'}
                </span>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Skills Offered</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(profile?.skillsOffered ?? []).length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>None listed</span>
                  ) : (
                    profile!.skillsOffered.map((s, i) => (
                      <span key={i} className="chip">{s.name} ({s.proficiency})</span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Skills Wanted</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(profile?.skillsWanted ?? []).length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>None listed</span>
                  ) : (
                    profile!.skillsWanted.map((s, i) => <span key={i} className="chip">{s}</span>)
                  )}
                </div>
              </div>
              {profile?.availability?.length ? (
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  <Clock size={13} style={{ display: 'inline', marginRight: 6 }} />
                  Availability: {profile.availability.map((a) => `${a.day} ${a.startTime}-${a.endTime}`).join(', ')} · Method: {profile.preferredMethod}
                </div>
              ) : null}
            </div>
          )}

          {activeTab === 'Saved' && isSelf && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {savedPosts.length === 0 ? (
                <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  <Bookmark size={28} style={{ margin: '0 auto 8px' }} />
                  <div>You have not saved any posts yet.</div>
                </div>
              ) : (
                savedPosts.map((item) => (
                  <div key={item.saveId} className="card" style={{ padding: 18 }}>
                    {item.unavailable ? (
                      <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                        <strong>Unavailable Saved Post:</strong> {item.unavailableReason} (Saved {relativeTime(item.savedAt)})
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {item.author && <UserAvatar userId={item.author.id} name={item.author.name} avatar={item.author.avatar} size={28} />}
                            <span style={{ fontWeight: 700, fontSize: 13.5 }}>{item.author?.name || 'Growly Member'}</span>
                            <span className="chip">{item.category}</span>
                            <DemoBadge show={Boolean(item.isDemo)} />
                          </div>
                          {item.postUrl && (
                            <Link href={item.postUrl} className="btn btn-primary btn-sm">Open Original Post</Link>
                          )}
                        </div>
                        {item.title && <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{item.title}</h4>}
                        <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>{item.content?.slice(0, 220)}</p>
                        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 8 }}>
                          Saved {relativeTime(item.savedAt)}
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Avatar Upload Modal */}
      {showAvatarModal && isSelf && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }} onClick={() => setShowAvatarModal(false)}>
          <div className="card" style={{ maxWidth: 420, width: '100%', padding: 24 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontWeight: 800, fontSize: 17 }}>Update Profile Picture</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAvatarModal(false)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <UserAvatar name={user.name} avatar={avatarPreview || user.avatar} size={96} linkToProfile={false} />
            </div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleSelectAvatar(e.target.files?.[0] || null)}
              className="form-input"
              style={{ marginBottom: 12 }}
            />
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 14 }}>
              Supported formats: JPG, JPEG, PNG, WebP (max 5 MB). Stored permanently in Growly media storage.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {user.avatar && (
                <button type="button" className="btn btn-outline btn-sm" style={{ color: '#dc2626' }} disabled={avatarBusy} onClick={() => void handleRemoveAvatar()}>
                  Remove Picture
                </button>
              )}
              <button type="button" className="btn btn-primary btn-sm" disabled={!avatarFile || avatarBusy} onClick={() => void handleUploadAvatar()}>
                {avatarBusy ? 'Saving…' : 'Save Picture'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editingPostId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }} onClick={() => setEditingPostId(null)}>
          <form className="card" style={{ maxWidth: 480, width: '100%', padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveEditPost}>
            <h3 style={{ fontWeight: 800, fontSize: 17 }}>Edit Post</h3>
            <input className="form-input" placeholder="Title (optional)" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            <textarea className="form-input" rows={4} value={editContent} onChange={(e) => setEditContent(e.target.value)} required />
            <select className="form-input" value={editVisibility} onChange={(e) => setEditVisibility(e.target.value as typeof editVisibility)}>
              <option value="public">Public</option>
              <option value="followers">Followers only</option>
              <option value="connections">Connections only</option>
              <option value="private">Private</option>
            </select>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingPostId(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
