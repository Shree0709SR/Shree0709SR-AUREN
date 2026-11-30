'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Image, Video, FileText, BarChart2, Zap, ChevronDown,
  Heart, MessageCircle, Share2, Bookmark, MoreHorizontal,
  Play, Radio, Calendar, Users, TrendingUp, Award, Briefcase,
  Star, ArrowRight, Bell, BookOpen, CheckCircle, Globe,
  MapPin, Coffee, PlusCircle, ChevronRight, Sparkles
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { mockPosts, mockWebinars, mockCourses, mockUsers, platformStats } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const feedTabs = ['For you', 'Following', 'Live', 'Upcoming', 'Free', 'Paid', 'Courses', 'Jobs', 'Companies', 'Popular'];

const pollData = [
  { option: 'React', votes: 142, pct: 48 },
  { option: 'Vue.js', votes: 68, pct: 23 },
  { option: 'Angular', votes: 55, pct: 18 },
  { option: 'Svelte', votes: 33, pct: 11 },
];

const sampleComments = [
  { author: mockUsers[1], text: 'This is incredibly helpful! Been looking for a good explanation of useCallback.', time: '2h ago', likes: 12 },
  { author: mockUsers[2], text: 'Would love to do a swap session on this. Can you teach React hooks? I teach Figma!', time: '3h ago', likes: 8 },
  { author: mockUsers[3], text: 'Bookmarked! This is exactly what I needed for my project.', time: '5h ago', likes: 5 },
];

function RichPostComposer() {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [postText, setPostText] = useState('');
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollVoted, setPollVoted] = useState<number | null>(null);

  const modes = [
    { id: 'photo', Icon: Image, label: 'Photo', color: 'var(--color-teal)' },
    { id: 'video', Icon: Video, label: 'Video', color: 'var(--color-primary)' },
    { id: 'doc', Icon: FileText, label: 'Article', color: 'var(--color-saffron-dark)' },
    { id: 'poll', Icon: BarChart2, label: 'Poll', color: 'var(--color-saffron)' },
    { id: 'skill', Icon: Zap, label: 'Skill offer', color: 'var(--color-saffron)' },
    { id: 'event', Icon: Calendar, label: 'Event', color: 'var(--color-red)' },
  ];

  const handlePost = () => {
    if (!postText.trim() && activeMode !== 'poll') return;
    setExpanded(false);
    setPostText('');
    setActiveMode(null);
    setPollOptions(['', '']);
  };

  return (
    <div className={`${styles.composer} card`}>
      <div className={styles.composerTop}>
        <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0 }}>
          {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'U'}
        </div>
        <button className={styles.composerInput} onClick={() => setExpanded(true)}>
          Share an update, ask a question, or offer a skill swap…
        </button>
      </div>

      {expanded && (
        <div className={styles.composerExpanded}>
          <textarea
            autoFocus
            className={styles.composerTextarea}
            placeholder={activeMode === 'skill' ? 'Describe the skill you can teach and what you want to learn in return…' : activeMode === 'poll' ? 'Ask a question…' : activeMode === 'event' ? 'Describe your event…' : "What's on your mind? Share knowledge, ask a question, or offer a swap…"}
            value={postText}
            onChange={e => setPostText(e.target.value)}
            rows={4}
          />

          {/* Poll builder */}
          {activeMode === 'poll' && (
            <div className={styles.pollBuilder}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Poll options</div>
              {pollOptions.map((opt, i) => (
                <div key={i} className={styles.pollOptionRow}>
                  <span className={styles.pollOptionLetter}>{String.fromCharCode(65 + i)}</span>
                  <input
                    type="text"
                    className="form-input"
                    placeholder={`Option ${i + 1}`}
                    value={opt}
                    onChange={e => setPollOptions(p => p.map((o, idx) => idx === i ? e.target.value : o))}
                    style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                  />
                </div>
              ))}
              {pollOptions.length < 4 && (
                <button className="btn btn-ghost btn-sm" onClick={() => setPollOptions(p => [...p, ''])}>
                  <PlusCircle size={14} /> Add option
                </button>
              )}
              <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
                <select className="form-input" style={{ width: 'auto', padding: '6px 12px', fontSize: '13px' }}>
                  <option>1 day</option><option>3 days</option><option>1 week</option><option>2 weeks</option>
                </select>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>poll duration</span>
              </div>
            </div>
          )}

          {/* Skill offer */}
          {activeMode === 'skill' && (
            <div className={styles.skillOfferBuilder}>
              <div className={styles.skillOfferRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" style={{ fontSize: '12px' }}>I can teach</label>
                  <input type="text" className="form-input" placeholder="e.g. React, Figma, Python" style={{ padding: '8px 12px', fontSize: '13px' }} />
                </div>
                <Zap size={18} style={{ color: 'var(--color-saffron)', flexShrink: 0, marginTop: 24 }} />
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" style={{ fontSize: '12px' }}>I want to learn</label>
                  <input type="text" className="form-input" placeholder="e.g. ML, AWS, Design" style={{ padding: '8px 12px', fontSize: '13px' }} />
                </div>
              </div>
            </div>
          )}

          {/* Mode picker */}
          <div className={styles.composerModes}>
            {modes.map(({ id, Icon, label, color }) => (
              <button
                key={id}
                className={`${styles.composerModeBtn} ${activeMode === id ? styles.composerModeBtnActive : ''}`}
                onClick={() => setActiveMode(m => m === id ? null : id)}
                title={label}
                style={activeMode === id ? { borderColor: color, color: color, background: color + '15' } : {}}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className={styles.composerFooter}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={14} style={{ color: 'var(--color-text-muted)' }} />
              <select style={{ border: 'none', background: 'transparent', fontSize: '13px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-sans)', cursor: 'pointer', outline: 'none' }}>
                <option>Everyone</option>
                <option>Followers only</option>
                <option>Connections only</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => { setExpanded(false); setActiveMode(null); }}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handlePost} disabled={!postText.trim() && activeMode !== 'poll'}>Post</button>
            </div>
          </div>
        </div>
      )}

      {!expanded && (
        <div className={styles.composerQuickActions}>
          {[
            { Icon: Image, label: 'Photo', id: 'photo' },
            { Icon: Video, label: 'Video', id: 'video' },
            { Icon: Zap, label: 'Skill offer', id: 'skill' },
            { Icon: BarChart2, label: 'Poll', id: 'poll' },
          ].map(({ Icon, label, id }) => (
            <button key={id} className={styles.composerQuickBtn} onClick={() => { setExpanded(true); setActiveMode(id); }}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LiveStrip() {
  const live = mockWebinars.filter(w => w.isLive);
  if (!live.length) return null;
  return (
    <div className={styles.strip}>
      <div className={styles.stripHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-live">🔴 LIVE NOW</span>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Happening right now</span>
        </div>
        <Link href={ROUTES.talks} className={styles.stripViewAll}>View all</Link>
      </div>
      <div className={styles.stripScroll}>
        {live.map(w => (
          <div key={w.id} className={`${styles.liveCard} card`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <span className="badge badge-live">LIVE</span>
              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{w.viewerCount} 👁</span>
            </div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text)', marginBottom: 6, lineHeight: 1.3 }}>{w.title}</div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 10 }}>by {w.host.name}</div>
            <Link href={ROUTES.talks} className="btn btn-primary btn-sm btn-full">Join Free →</Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function OngoingStrip() {
  const enrolled = mockCourses.filter(c => c.isEnrolled);
  if (!enrolled.length) return null;
  return (
    <div className={styles.strip}>
      <div className={styles.stripHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={16} style={{ color: 'var(--color-teal)' }} />
          <span style={{ fontSize: '14px', fontWeight: 700 }}>Continue learning</span>
        </div>
        <Link href={ROUTES.courses} className={styles.stripViewAll}>All courses</Link>
      </div>
      <div className={styles.stripScroll}>
        {enrolled.map(c => (
          <div key={c.id} className={`${styles.ongoingCard} card`}>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 4 }}>{c.instructor.name}</div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: 8, lineHeight: 1.3 }}>{c.title}</div>
            <div className="progress-bar" style={{ marginBottom: 6 }}>
              <div className="progress-fill progress-teal" style={{ width: `${c.progress}%` }} />
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 10 }}>{c.progress}% complete</div>
            <Link href={ROUTES.courses} className="btn btn-teal btn-sm btn-full">Continue →</Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function UpcomingStrip() {
  const upcoming = mockWebinars.filter(w => !w.isLive).slice(0, 4);
  return (
    <div className={styles.strip}>
      <div className={styles.stripHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={16} style={{ color: 'var(--color-saffron)' }} />
          <span style={{ fontSize: '14px', fontWeight: 700 }}>Upcoming events</span>
        </div>
        <Link href={ROUTES.talks} className={styles.stripViewAll}>See all</Link>
      </div>
      <div className={styles.stripScroll}>
        {upcoming.map(w => (
          <div key={w.id} className={`${styles.upcomingCard} card`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className={`badge ${w.price === 0 ? 'badge-teal' : 'badge-saffron'}`}>{w.price === 0 ? 'Free' : `₹${w.price}`}</span>
              {w.isDemo && <span className="badge badge-neutral">Demo</span>}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-saffron)', fontWeight: 600, marginBottom: 4 }}>{w.date} · {w.time}</div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: 6, lineHeight: 1.3 }}>{w.title}</div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 10 }}>by {w.host.name} · {w.seatsLeft} seats left</div>
            <Link href={ROUTES.talks} className={`btn btn-sm btn-full ${w.isRegistered ? 'btn-teal' : 'btn-outline'}`}>
              {w.isRegistered ? '✓ Registered' : 'Register'}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function PollPost({ post }: { post: (typeof mockPosts)[0] }) {
  const [voted, setVoted] = useState<number | null>(null);
  const [liked, setLiked] = useState(post.isLiked ?? false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const totalVotes = pollData.reduce((s, p) => s + p.votes, 0);

  return (
    <div className={`${styles.postCard} card`}>
      <div className={styles.postHeader}>
        <Link href={ROUTES.profile(post.author.id)} className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, textDecoration: 'none' }}>
          {post.author.initials}
        </Link>
        <div className={styles.postMeta}>
          <div className={styles.postAuthor}>
            <Link href={ROUTES.profile(post.author.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{post.author.name}</Link>
            {post.author.isVerified && <span className="verified-badge">✓</span>}
          </div>
          <div className={styles.postSubMeta}>{post.author.headline} · {post.time}</div>
        </div>
        <button className={styles.postMore}><MoreHorizontal size={18} /></button>
      </div>
      <div className={styles.postBody}>
        <div className={`${styles.postTypeBadge}`} style={{ background: 'var(--color-saffron-subtle)', color: 'var(--color-saffron-dark)', borderColor: 'var(--color-saffron)' }}>
          <BarChart2 size={12} /> Poll
        </div>
        <p className={styles.postContent}>Which frontend framework should I learn in 2027? 🤔</p>
        <div className={styles.pollOptions}>
          {pollData.map((opt, i) => (
            <button
              key={i}
              className={`${styles.pollOption} ${voted === i ? styles.pollOptionVoted : ''} ${voted !== null ? styles.pollOptionResult : ''}`}
              onClick={() => !voted && setVoted(i)}
            >
              <div className={styles.pollOptionBar} style={{ width: voted !== null ? `${opt.pct}%` : '0%', background: voted === i ? 'var(--color-primary)' : 'var(--color-bg-secondary)' }} />
              <span className={styles.pollOptionLabel}>
                {voted === i && <CheckCircle size={12} style={{ color: 'var(--color-primary)' }} />}
                {opt.option}
              </span>
              {voted !== null && <span className={styles.pollOptionPct}>{opt.pct}%</span>}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 8 }}>
          {voted !== null ? `${totalVotes} votes · 2 days left` : `${totalVotes} votes · Vote to see results`}
        </div>
      </div>
      <div className={styles.postActions}>
        <button className={`${styles.postAction} ${liked ? styles.postActionLiked : ''}`} onClick={() => { setLiked(l => !l); setLikeCount(c => liked ? c - 1 : c + 1); }}>
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {likeCount}
        </button>
        <button className={styles.postAction}><MessageCircle size={16} /> {post.comments}</button>
        <button className={styles.postAction}><Share2 size={16} /> {post.shares}</button>
      </div>
    </div>
  );
}

function FeedPost({ post }: { post: (typeof mockPosts)[0] }) {
  const [liked, setLiked] = useState(post.isLiked ?? false);
  const [saved, setSaved] = useState(post.isSaved ?? false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(sampleComments);
  const { user } = useAuth();

  const handleLike = () => { setLiked(l => !l); setLikeCount(c => liked ? c - 1 : c + 1); };

  const handleComment = () => {
    if (!commentText.trim()) return;
    setComments(c => [{ author: mockUsers[0], text: commentText, time: 'just now', likes: 0 }, ...c]);
    setCommentText('');
  };

  return (
    <div className={`${styles.postCard} card`}>
      {post.type === 'sponsored' && <div className={styles.sponsoredLabel}>{post.sponsorLabel}</div>}

      <div className={styles.postHeader}>
        <Link href={ROUTES.profile(post.author.id)} className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, textDecoration: 'none' }}>
          {post.author.initials}
        </Link>
        <div className={styles.postMeta}>
          <div className={styles.postAuthor}>
            <Link href={ROUTES.profile(post.author.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{post.author.name}</Link>
            {post.author.isVerified && <span className="verified-badge">✓</span>}
          </div>
          <div className={styles.postSubMeta}>{post.author.headline} · {post.time}</div>
        </div>
        <button className={styles.postMore}><MoreHorizontal size={18} /></button>
      </div>

      <div className={styles.postBody}>
        {post.type === 'skill-offer' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-saffron-subtle)', color: 'var(--color-saffron-dark)', borderColor: 'var(--color-saffron)' }}><Zap size={12} /> Skill Offer</div>}
        {post.type === 'achievement' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-teal-subtle)', color: 'var(--color-teal-dark)', borderColor: 'var(--color-teal)' }}><Award size={12} /> Achievement</div>}
        {post.type === 'job' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-primary-subtle)', color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}><Briefcase size={12} /> Job Opportunity</div>}
        {post.type === 'announcement' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-red-subtle)', color: 'var(--color-red)', borderColor: 'var(--color-red)' }}><Bell size={12} /> Announcement</div>}

        <p className={styles.postContent}>{post.content}</p>

        {post.tags && (
          <div className={styles.postTags}>
            {post.tags.map(t => <Link key={t} href={`/search?q=${t}`} className={styles.postTag}>#{t}</Link>)}
          </div>
        )}

        {/* Skill offer card inside post */}
        {post.type === 'skill-offer' && (
          <div className={styles.skillOfferCard}>
            <div className={styles.skillOfferChip}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>TEACHES</span>
              <strong style={{ color: 'var(--color-primary)' }}>{post.author.teaches?.[0] ?? 'React'}</strong>
            </div>
            <Zap size={16} style={{ color: 'var(--color-saffron)' }} />
            <div className={styles.skillOfferChip}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>WANTS</span>
              <strong style={{ color: 'var(--color-saffron-dark)' }}>{post.author.wants?.[0] ?? 'ML'}</strong>
            </div>
            <Link href={ROUTES.skillSwaps} className="btn btn-saffron btn-sm" style={{ marginLeft: 'auto' }}>
              <Zap size={12} /> Swap
            </Link>
          </div>
        )}
      </div>

      <div className={styles.postActions}>
        <button className={`${styles.postAction} ${liked ? styles.postActionLiked : ''}`} onClick={handleLike}>
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {likeCount}
        </button>
        <button className={`${styles.postAction} ${showComments ? styles.postActionActive : ''}`} onClick={() => setShowComments(s => !s)}>
          <MessageCircle size={16} /> {post.comments}
        </button>
        <button className={styles.postAction}><Share2 size={16} /> {post.shares}</button>
        <Link href={`/home/post/${post.id}`} className={styles.postAction} style={{ marginLeft: 'auto', marginRight: 0, fontSize: '11px', color: 'var(--color-text-muted)' }}>
          View post →
        </Link>
        <button className={`${styles.postAction} ${saved ? styles.postActionSaved : ''}`} onClick={() => setSaved(s => !s)}>
          <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {showComments && (
        <div className={styles.commentsSection}>
          <div className={styles.commentInput}>
            <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>
              {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'ME'}
            </div>
            <input
              type="text"
              className="form-input"
              placeholder="Write a comment…"
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleComment()}
              style={{ flex: 1, fontSize: '13px', padding: '8px 12px' }}
            />
            {commentText && <button className="btn btn-primary btn-sm" onClick={handleComment}>Post</button>}
          </div>
          {comments.slice(0, 3).map((c, i) => (
            <div key={i} className={styles.commentRow}>
              <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{c.author.initials}</div>
              <div className={styles.commentBubble}>
                <div className={styles.commentAuthor}>{c.author.name} · <span style={{ fontWeight: 400, color: 'var(--color-text-muted)' }}>{c.time}</span></div>
                <div className={styles.commentText}>{c.text}</div>
                <div className={styles.commentActions}>
                  <button style={{ fontSize: '11px', color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>👍 {c.likes}</button>
                  <button style={{ fontSize: '11px', color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>Reply</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LeftColumn() {
  const { user } = useAuth();
  const strength = user?.profileStrength ?? 25;

  return (
    <div className={styles.leftCol}>
      <div className={`${styles.profileCard} card`}>
        <div className={styles.profileCover} />
        <div className={styles.profileCardBody}>
          <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '28px', marginTop: '-40px', border: '4px solid var(--color-bg-elevated)' }}>
            {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'U'}
          </div>
          <Link href={user ? ROUTES.profile(user.id) : ROUTES.login} className={styles.profileName}>{user?.name ?? 'Your Name'}</Link>
          <div className={styles.profileHeadline}>{user?.headline ?? 'Complete your profile'}</div>
          <div className={styles.swapCredits}>
            <Zap size={14} style={{ color: 'var(--color-saffron)' }} />
            <span><strong>{user?.swapCredits ?? 0}</strong> swap credits</span>
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 6 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Profile strength</span>
              <span style={{ fontWeight: 700, color: strength > 70 ? 'var(--color-teal)' : 'var(--color-saffron)' }}>{strength}%</span>
            </div>
            <div className="progress-bar">
              <div className={`progress-fill ${strength > 70 ? 'progress-teal' : 'progress-saffron'}`} style={{ width: `${strength}%` }} />
            </div>
          </div>
          <div className={styles.profileStats}>
            <div className={styles.profileStat}><strong>12</strong><span>Swaps</span></div>
            <div className={styles.profileStatDiv} />
            <div className={styles.profileStat}><strong>2.4K</strong><span>Followers</span></div>
            <div className={styles.profileStatDiv} />
            <div className={styles.profileStat}><strong>5</strong><span>Courses</span></div>
          </div>
        </div>
      </div>

      <div className={`${styles.shortcutsCard} card`}>
        <div className={styles.shortcutsTitle}>Quick access</div>
        {[
          { icon: <Zap size={15} />, label: 'My skills & swaps', href: ROUTES.skillSwaps },
          { icon: <BookOpen size={15} />, label: 'My courses', href: ROUTES.courses },
          { icon: <Briefcase size={15} />, label: 'My workspaces', href: ROUTES.work },
          { icon: <Users size={15} />, label: 'Groups', href: '/groups' },
          { icon: <Bookmark size={15} />, label: 'Saved items', href: '#saved' },
          { icon: <Play size={15} />, label: 'Demo Hub', href: ROUTES.demo },
        ].map(item => (
          <Link key={item.label} href={item.href} className={styles.shortcut}>
            <span className={styles.shortcutIcon}>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>

      <div className={`${styles.trendingCard} card`}>
        <div className={styles.shortcutsTitle}>🔥 Trending skills</div>
        {['React', 'Machine Learning', 'Figma', 'AWS', 'Python', 'Product Management'].map((skill, i) => (
          <Link key={skill} href={`/search?q=${skill}`} className={styles.trendingItem}>
            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', width: 16 }}>#{i + 1}</span>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>{skill}</span>
            <TrendingUp size={12} style={{ color: 'var(--color-teal)', marginLeft: 'auto' }} />
          </Link>
        ))}
      </div>
    </div>
  );
}

function RightColumn() {
  return (
    <div className={styles.rightCol}>
      <div className={`${styles.swapPeopleCard} card`}>
        <div className={styles.rightColTitle}>
          People to swap with
          <Link href={ROUTES.skills} style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600 }}>See all</Link>
        </div>
        {mockUsers.slice(0, 4).map(u => (
          <div key={u.id} className={styles.swapPerson}>
            <Link href={ROUTES.profile(u.id)} className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0, textDecoration: 'none' }}>
              {u.initials}
            </Link>
            <div className={styles.swapPersonInfo}>
              <div style={{ fontSize: '13px', fontWeight: 700 }}>
                <Link href={ROUTES.profile(u.id)} style={{ color: 'var(--color-text)', textDecoration: 'none' }}>{u.name}</Link>
                {u.isVerified && <span className="verified-badge" style={{ marginLeft: 4 }}>✓</span>}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 4, lineHeight: 1.3 }}>{u.matchReason}</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {u.teaches.slice(0, 1).map(s => <span key={s} className="chip" style={{ fontSize: '10px' }}>{s}</span>)}
              </div>
            </div>
            <Link href={ROUTES.skillSwaps} className="btn btn-primary btn-sm">Swap</Link>
          </div>
        ))}
      </div>

      <div className={`${styles.eventsCard} card`}>
        <div className={styles.rightColTitle}>
          Events this week
          <Link href={ROUTES.talks} style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600 }}>All →</Link>
        </div>
        {mockWebinars.slice(0, 3).map(w => (
          <Link key={w.id} href={ROUTES.talks} className={styles.eventItem}>
            <div className={styles.eventItemDate}>
              <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-primary)' }}>{w.isLive ? '🔴' : '📅'}</span>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, lineHeight: 1.3 }}>{w.title}</div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{w.isLive ? 'Live now' : `${w.date} · ${w.time}`}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className={`${styles.eventsCard} card`}>
        <div className={styles.rightColTitle}>
          Trending courses
          <Link href={ROUTES.courses} style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600 }}>Browse →</Link>
        </div>
        {mockCourses.slice(0, 3).map(c => (
          <div key={c.id} className={styles.eventItem}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, lineHeight: 1.3 }}>{c.title}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <span style={{ fontSize: '10px' }}>⭐ {c.rating}</span>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{c.students.toLocaleString('en-IN')} students</span>
                <span className={`badge ${c.isFree ? 'badge-teal' : 'badge-saffron'}`} style={{ fontSize: '10px' }}>{c.isFree ? 'Free' : `₹${c.price}`}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={`${styles.aiMatchCard} card`}>
        <div className={styles.aiMatchHeader}>
          <Sparkles size={16} style={{ color: 'var(--color-saffron)' }} />
          <span>Your AI match of the day</span>
        </div>
        <div className={styles.aiMatchPerson}>
          <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '20px', flexShrink: 0 }}>{mockUsers[0].initials}</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>{mockUsers[0].name}</div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 6 }}>{mockUsers[0].headline}</div>
            <span className="badge badge-saffron">98% match</span>
          </div>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.5, margin: '10px 0' }}>
          Teaches React · Wants ML · Same city · Free this weekend
        </div>
        <Link href={ROUTES.profile(mockUsers[0].id)} className="btn btn-saffron btn-sm btn-full">
          <Zap size={12} /> Request swap
        </Link>
      </div>

      <div className={styles.demoCard} style={{ background: 'var(--color-primary-subtle)', border: '1.5px solid var(--color-primary)' }}>
        <div style={{ fontSize: '24px', marginBottom: 8 }}>🎯</div>
        <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: 6 }}>Try the Demo Hub</div>
        <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: 12, lineHeight: 1.4 }}>See every feature of Hunar with sample data.</div>
        <Link href={ROUTES.demo} className="btn btn-primary btn-sm btn-full">Explore Demo →</Link>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('For you');
  const { user } = useAuth();
  const [showPoll, setShowPoll] = useState(true);

  const feedPosts = [...mockPosts];

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <div className="hide-mobile">
            <LeftColumn />
          </div>

          <div className={styles.feed}>
            <LiveStrip />
            <OngoingStrip />
            <UpcomingStrip />
            <RichPostComposer />

            <div className={`${styles.feedTabs} scroll-x`}>
              {feedTabs.map(tab => (
                <button key={tab} className={`${styles.feedTab} ${activeTab === tab ? styles.feedTabActive : ''}`} onClick={() => setActiveTab(tab)}>
                  {tab}
                </button>
              ))}
            </div>

            <div className={styles.posts}>
              {feedPosts.map((post, i) => (
                <React.Fragment key={post.id}>
                  {i === 1 && showPoll && <PollPost post={post} />}
                  <FeedPost post={post} />
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="hide-mobile hide-tablet">
            <RightColumn />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
