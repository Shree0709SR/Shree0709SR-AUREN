'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Heart, MessageCircle, Share2, Bookmark, MoreHorizontal,
  ArrowLeft, Zap, Award, Briefcase, Bell, Send, ChevronRight,
  TrendingUp, Users, Globe, Loader2
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockPosts, mockUsers } from '@/lib/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const allComments = [
  { id: 'c1', author: mockUsers[0], text: 'This is incredibly helpful! I\'ve been struggling with useCallback vs useMemo for weeks. The example with the counter is perfect.', time: '2h ago', likes: 12, replies: [
    { author: mockUsers[1], text: 'Agreed! The mental model of "is this a value or a function?" really clicked for me.', time: '1h ago', likes: 5 },
  ]},
  { id: 'c2', author: mockUsers[1], text: 'Would love to do a swap session on this! I teach Figma and I\'ve been wanting to learn React hooks properly. DM me? 🙌', time: '3h ago', likes: 8, replies: [] },
  { id: 'c3', author: mockUsers[2], text: 'Super well explained. One thing I\'d add — in React 19, the compiler handles most of these memoization decisions automatically. Worth mentioning!', time: '4h ago', likes: 15, replies: [
    { author: mockUsers[0], text: 'Great point! That\'s true for most cases but it\'s still valuable to understand the fundamentals.', time: '3h ago', likes: 7 },
  ]},
  { id: 'c4', author: mockUsers[3], text: 'Bookmarked and shared with my team. We\'ve been having this exact debate this sprint. Perfect timing!', time: '5h ago', likes: 6, replies: [] },
  { id: 'c5', author: mockUsers[4] ?? mockUsers[0], text: 'Your teaching style is so clear. Would you consider doing a full course on advanced React patterns? Would definitely enroll!', time: '8h ago', likes: 22, replies: [] },
];

const relatedPosts = mockPosts.slice(1, 4);

function CommentThread({ comment, depth = 0 }: { comment: (typeof allComments)[0]; depth?: number }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(comment.likes);
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const { user } = useAuth();

  return (
    <div className={`${styles.commentThread} ${depth > 0 ? styles.commentReply : ''}`}>
      <div className={styles.commentRow}>
        <Link href={ROUTES.profile(comment.author.id)}>
          <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0 }}>
            {comment.author.initials}
          </div>
        </Link>
        <div className={styles.commentContent}>
          <div className={styles.commentHeader}>
            <Link href={ROUTES.profile(comment.author.id)} className={styles.commentAuthor}>{comment.author.name}</Link>
            {comment.author.isVerified && <span className="verified-badge">✓</span>}
            <span className={styles.commentMeta}>{comment.author.headline}</span>
            <span className={styles.commentTime}>{comment.time}</span>
          </div>
          <p className={styles.commentBody}>{comment.text}</p>
          <div className={styles.commentActionBar}>
            <button
              className={`${styles.commentAction} ${liked ? styles.commentActionActive : ''}`}
              onClick={() => { setLiked(l => !l); setLikeCount(c => liked ? c - 1 : c + 1); }}
            >
              <Heart size={13} fill={liked ? 'currentColor' : 'none'} /> {likeCount}
            </button>
            <button className={styles.commentAction} onClick={() => setShowReply(r => !r)}>
              <MessageCircle size={13} /> Reply
            </button>
            {comment.author.teaches?.length > 0 && (
              <Link href={ROUTES.skillSwaps} className={styles.commentSwapBtn}>
                <Zap size={12} /> Swap
              </Link>
            )}
          </div>
          {showReply && (
            <div className={styles.replyInput}>
              <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>
                {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'ME'}
              </div>
              <input
                type="text"
                className="form-input"
                placeholder={`Reply to ${comment.author.name}…`}
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                autoFocus
                style={{ flex: 1, fontSize: '13px', padding: '8px 12px' }}
              />
              {replyText && (
                <button className="btn btn-primary btn-sm" onClick={() => { setReplyText(''); setShowReply(false); }}>
                  <Send size={12} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {comment.replies?.map((reply, i) => (
        <CommentThread key={i} comment={{ ...reply, id: `${comment.id}-r${i}`, replies: [] }} depth={1} />
      ))}
    </div>
  );
}

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const postId = params?.id as string;

  const post = mockPosts.find(p => p.id === postId) ?? mockPosts[0];
  const [liked, setLiked] = useState(post.isLiked ?? false);
  const [saved, setSaved] = useState(post.isSaved ?? false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(allComments);
  const [loading, setLoading] = useState(false);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));
    setComments(c => [{
      id: `new-${Date.now()}`,
      author: mockUsers[0],
      text: commentText,
      time: 'just now',
      likes: 0,
      replies: []
    }, ...c]);
    setCommentText('');
    setLoading(false);
  };

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          {/* Main content */}
          <div className={styles.mainCol}>
            {/* Back */}
            <button className={styles.backBtn} onClick={() => router.back()}>
              <ArrowLeft size={16} /> Back to feed
            </button>

            {/* Post card */}
            <div className={`${styles.postCard} card`}>
              {post.type === 'sponsored' && (
                <div className={styles.sponsoredLabel}>{post.sponsorLabel}</div>
              )}

              <div className={styles.postHeader}>
                <Link href={ROUTES.profile(post.author.id)}>
                  <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>
                    {post.author.initials}
                  </div>
                </Link>
                <div className={styles.postMeta}>
                  <div className={styles.postAuthor}>
                    <Link href={ROUTES.profile(post.author.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{post.author.name}</Link>
                    {post.author.isVerified && <span className="verified-badge">✓</span>}
                  </div>
                  <div className={styles.postSub}>{post.author.headline}</div>
                  <div className={styles.postSub} style={{ marginTop: 2 }}>{post.time} · <Globe size={11} style={{ verticalAlign: 'middle' }} /> Everyone</div>
                </div>
                <button className={styles.postMore}><MoreHorizontal size={18} /></button>
              </div>

              <div className={styles.postBody}>
                {post.type === 'skill-offer' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-saffron-subtle)', color: 'var(--color-saffron-dark)', borderColor: 'var(--color-saffron)' }}><Zap size={12} /> Skill Offer</div>}
                {post.type === 'achievement' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-teal-subtle)', color: 'var(--color-teal-dark)', borderColor: 'var(--color-teal)' }}><Award size={12} /> Achievement</div>}
                {post.type === 'job' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-primary-subtle)', color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}><Briefcase size={12} /> Job</div>}
                {post.type === 'announcement' && <div className={styles.postTypeBadge} style={{ background: 'var(--color-red-subtle)', color: 'var(--color-red)', borderColor: 'var(--color-red)' }}><Bell size={12} /> Announcement</div>}

                <p className={styles.postContent}>{post.content}</p>

                {post.tags && (
                  <div className={styles.postTags}>
                    {post.tags.map(t => <Link key={t} href={`/search?q=${t}`} className={styles.postTag}>#{t}</Link>)}
                  </div>
                )}

                {post.type === 'skill-offer' && (
                  <div className={styles.skillOfferCard}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Teaches</div>
                      <strong style={{ color: 'var(--color-primary)' }}>{post.author.teaches?.[0] ?? 'React'}</strong>
                    </div>
                    <Zap size={18} style={{ color: 'var(--color-saffron)' }} />
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Wants</div>
                      <strong style={{ color: 'var(--color-saffron-dark)' }}>{post.author.wants?.[0] ?? 'ML'}</strong>
                    </div>
                    <Link href={ROUTES.skillSwaps} className="btn btn-saffron" style={{ marginLeft: 'auto' }}>
                      <Zap size={14} /> Request swap
                    </Link>
                  </div>
                )}
              </div>

              {/* Reactions summary */}
              <div className={styles.reactionsRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--color-text-muted)' }}>
                  <span>❤️ 🎉 👏</span>
                  <span>{likeCount} reactions</span>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                  {post.comments} comments · {post.shares} shares
                </div>
              </div>

              {/* Post actions */}
              <div className={styles.postActions}>
                <button className={`${styles.postAction} ${liked ? styles.postActionLiked : ''}`} onClick={() => { setLiked(l => !l); setLikeCount(c => liked ? c - 1 : c + 1); }}>
                  <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> Like
                </button>
                <button className={styles.postAction}><MessageCircle size={18} /> Comment</button>
                <button className={styles.postAction}><Share2 size={18} /> Share</button>
                <button className={`${styles.postAction} ${saved ? styles.postActionSaved : ''}`} onClick={() => setSaved(s => !s)}>
                  <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /> Save
                </button>
              </div>
            </div>

            {/* Comments */}
            <div className={`${styles.commentsCard} card`}>
              <h2 className={styles.commentsTitle}>{post.comments} Comments</h2>

              {/* Comment input */}
              <div className={styles.commentInputRow}>
                <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0 }}>
                  {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'ME'}
                </div>
                <div className={styles.commentInputWrap}>
                  <textarea
                    className={styles.commentTextarea}
                    placeholder="Add a comment…"
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    rows={2}
                  />
                  {commentText.trim() && (
                    <div className={styles.commentSubmitRow}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setCommentText('')}>Cancel</button>
                      <button className="btn btn-primary btn-sm" onClick={handleComment} disabled={loading}>
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Post
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Comment list */}
              <div className={styles.commentList}>
                {comments.map(c => <CommentThread key={c.id} comment={c} />)}
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <div className={styles.sideCol}>
            {/* Author card */}
            <div className={`${styles.authorCard} card`}>
              <div className={styles.authorHeader}>
                <Link href={ROUTES.profile(post.author.id)}>
                  <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '28px' }}>
                    {post.author.initials}
                  </div>
                </Link>
                <div>
                  <Link href={ROUTES.profile(post.author.id)} className={styles.authorName}>{post.author.name}</Link>
                  {post.author.isVerified && <span className="verified-badge">✓</span>}
                  <div className={styles.authorSub}>{post.author.headline}</div>
                  <div className={styles.authorSub}>{post.author.city}</div>
                </div>
              </div>
              <div className={styles.authorStats}>
                <div className={styles.authorStat}><strong>{post.author.swapsDone}</strong><span>Swaps</span></div>
                <div className={styles.authorStat}><strong>⭐ {post.author.rating}</strong><span>Rating</span></div>
                <div className={styles.authorStat}><strong>{post.author.reviews}</strong><span>Reviews</span></div>
              </div>
              <div className={styles.authorSkills}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8 }}>Teaches</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {post.author.teaches?.slice(0, 3).map(s => <span key={s} className="chip">{s}</span>)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <Link href={ROUTES.skillSwaps} className="btn btn-saffron btn-sm" style={{ flex: 1 }}>
                  <Zap size={13} /> Swap
                </Link>
                <Link href={ROUTES.profile(post.author.id)} className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                  Profile
                </Link>
              </div>
            </div>

            {/* Related posts */}
            <div className={`${styles.relatedCard} card`}>
              <h3 className={styles.relatedTitle}>More from {post.author.name}</h3>
              {relatedPosts.map(rp => (
                <Link key={rp.id} href={`/home/post/${rp.id}`} className={styles.relatedPost}>
                  <p className={styles.relatedText}>{rp.content.slice(0, 90)}…</p>
                  <div className={styles.relatedMeta}>
                    <Heart size={12} /> {rp.likes}
                    <MessageCircle size={12} /> {rp.comments}
                    <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--color-text-muted)' }}>{rp.time}</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Trending */}
            <div className={`${styles.relatedCard} card`}>
              <h3 className={styles.relatedTitle}>Trending topics</h3>
              {['React Hooks', 'Machine Learning', 'Figma 2027', 'Skill Swapping', 'AWS CDK', 'TypeScript 5'].map((tag, i) => (
                <Link key={tag} href={`/search?q=${tag}`} className={styles.trendingTag}>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>#{i + 1}</span>
                  <span>#{tag}</span>
                  <TrendingUp size={12} style={{ color: 'var(--color-teal)', marginLeft: 'auto' }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
