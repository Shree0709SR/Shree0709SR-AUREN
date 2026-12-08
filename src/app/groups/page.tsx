'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users, Globe, Lock, Plus, Search, MessageSquare,
  BookOpen, Zap, LogIn, Star, Pin
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { mockUsers, mockPosts } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type GroupTab = 'my-groups' | 'discover' | 'invited';

interface Group {
  id: string;
  name: string;
  description: string;
  members: number;
  posts: number;
  category: string;
  isPrivate: boolean;
  isJoined: boolean;
  isAdmin?: boolean;
  cover: string;
  tags: string[];
  lastActivity: string;
  topMembers: (typeof mockUsers)[0][];
}

const groups: Group[] = [
  {
    id: 'g1',
    name: 'React Developers India',
    description: 'A community for React developers across India — share tips, ask questions, offer swaps, and grow together.',
    members: 8_412,
    posts: 342,
    category: 'Technology',
    isPrivate: false,
    isJoined: true,
    isAdmin: false,
    cover: 'linear-gradient(135deg, #2A2D7A, #5558C8)',
    tags: ['React', 'JavaScript', 'Frontend'],
    lastActivity: '2 minutes ago',
    topMembers: mockUsers.slice(0, 3),
  },
  {
    id: 'g2',
    name: 'ML & AI Learners',
    description: 'Beginners and enthusiasts learning Machine Learning together. Weekly reading groups, swap sessions, and study circles.',
    members: 5_280,
    posts: 218,
    category: 'Technology',
    isPrivate: false,
    isJoined: true,
    isAdmin: true,
    cover: 'linear-gradient(135deg, #0D7F6E, #26A99A)',
    tags: ['Machine Learning', 'Python', 'AI'],
    lastActivity: '15 minutes ago',
    topMembers: mockUsers.slice(1, 4),
  },
  {
    id: 'g3',
    name: 'Bangalore Tech Swaps',
    description: 'Skill swapping community exclusively for Bangalore techies. Meet, teach, learn.',
    members: 2_156,
    posts: 143,
    category: 'Community',
    isPrivate: false,
    isJoined: false,
    cover: 'linear-gradient(135deg, #F28C28, #C8641A)',
    tags: ['Bangalore', 'Swaps', 'Networking'],
    lastActivity: '1 hour ago',
    topMembers: mockUsers.slice(0, 2),
  },
  {
    id: 'g4',
    name: 'UI/UX Designers Circle',
    description: 'Share your designs, get feedback, and swap Figma/Design skills with developers.',
    members: 3_890,
    posts: 267,
    category: 'Design',
    isPrivate: false,
    isJoined: false,
    cover: 'linear-gradient(135deg, #9B59B6, #6C3483)',
    tags: ['Figma', 'UX', 'Design'],
    lastActivity: '30 minutes ago',
    topMembers: mockUsers.slice(2, 5),
  },
  {
    id: 'g5',
    name: 'Startup Founders Mastermind',
    description: 'Private group for early-stage founders. Share struggles, wins, and find co-founders.',
    members: 892,
    posts: 89,
    category: 'Business',
    isPrivate: true,
    isJoined: false,
    cover: 'linear-gradient(135deg, #E74C3C, #9B1B1B)',
    tags: ['Startups', 'Founders', 'Business'],
    lastActivity: '2 hours ago',
    topMembers: mockUsers.slice(1, 3),
  },
  {
    id: 'g6',
    name: 'AWS & Cloud Practitioners',
    description: 'Everything AWS — certifications, architecture discussions, and skill swaps. Share what you know!',
    members: 4_120,
    posts: 198,
    category: 'Technology',
    isPrivate: false,
    isJoined: false,
    cover: 'linear-gradient(135deg, #F39C12, #E67E22)',
    tags: ['AWS', 'Cloud', 'DevOps'],
    lastActivity: '45 minutes ago',
    topMembers: mockUsers.slice(3, 5),
  },
];

const categories = ['All', 'Technology', 'Design', 'Business', 'Community', 'Education', 'Health'];

const pinnedPosts = [
  { title: 'Weekly Swap Thread — Dec 2026', desc: 'Post your skill offer here and find partners for this week!', author: mockUsers[0], time: '1 day ago' },
  { title: '📌 Group rules & code of conduct', desc: 'Please read before posting. All members are expected to follow these.', author: mockUsers[1], time: '1 month ago' },
];

function GroupCard({ group, onJoin }: { group: Group; onJoin: (id: string) => void }) {
  return (
    <div className={`${styles.groupCard} card card-hoverable`}>
      <div className={styles.groupCover} style={{ background: group.cover }}>
        <div className={styles.groupCoverOverlay} />
        {group.isPrivate && (
          <div className={styles.privateBadge}><Lock size={12} /> Private</div>
        )}
        {group.isAdmin && (
          <div className={styles.adminBadge}><Star size={12} /> Admin</div>
        )}
      </div>
      <div className={styles.groupBody}>
        <h3 className={styles.groupName}>{group.name}</h3>
        <p className={styles.groupDesc}>{group.description}</p>
        <div className={styles.groupTags}>
          {group.tags.map(t => <span key={t} className={styles.groupTag}>#{t}</span>)}
        </div>
        <div className={styles.groupMeta}>
          <span><Users size={12} /> {group.members.toLocaleString('en-IN')} members</span>
          <span><MessageSquare size={12} /> {group.posts} posts/week</span>
          <span style={{ color: 'var(--color-teal)' }}>● {group.lastActivity}</span>
        </div>
        <div className={styles.groupFooter}>
          <div className={styles.topMembers}>
            {group.topMembers.slice(0, 3).map((m, i) => (
              <div key={m.id} className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', marginLeft: i > 0 ? -8 : 0, border: '2px solid var(--color-bg-elevated)' }}>
                {m.initials}
              </div>
            ))}
          </div>
          {group.isJoined ? (
            <div className={styles.joinedActions}>
              <button className="btn btn-outline btn-sm"><MessageSquare size={13} /> Post</button>
              <Link href={`/groups/${group.id}`} className="btn btn-ghost btn-sm">View</Link>
            </div>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onJoin(group.id)}
            >
              <LogIn size={13} /> Join
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function GroupDetail({ group }: { group: Group }) {
  const [activeTab, setActiveTab] = useState<'posts' | 'members' | 'events' | 'about'>('posts');

  return (
    <div className={styles.groupDetail}>
      {/* Cover */}
      <div className={styles.detailCover} style={{ background: group.cover }}>
        <div className={styles.detailCoverOverlay} />
        <div className={styles.detailCoverContent}>
          <h1 className={styles.detailName}>{group.name}</h1>
          <div className={styles.detailMeta}>
            <span>{group.isPrivate ? <><Lock size={13} /> Private</> : <><Globe size={13} /> Public</>}</span>
            <span>· {group.members.toLocaleString('en-IN')} members</span>
            <span>· {group.category}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`tabs ${styles.detailTabs}`}>
        {(['posts', 'members', 'events', 'about'] as const).map(tab => (
          <button key={tab} className={`tab-item ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className={styles.detailBody}>
        {/* Posts tab */}
        {activeTab === 'posts' && (
          <div className={styles.detailPosts}>
            {/* Pinned */}
            {pinnedPosts.map((p, i) => (
              <div key={i} className={`${styles.pinnedPost} card`}>
                <div className={styles.pinnedLabel}><Pin size={12} /> Pinned</div>
                <div className={styles.pinnedTitle}>{p.title}</div>
                <p className={styles.pinnedDesc}>{p.desc}</p>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 8 }}>
                  By {p.author.name} · {p.time}
                </div>
              </div>
            ))}

            {/* Feed posts */}
            {mockPosts.slice(0, 3).map(post => (
              <div key={post.id} className={`${styles.groupPost} card`}>
                <div className={styles.postHeader}>
                  <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>{post.author.initials}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{post.author.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{post.author.headline} · {post.time}</div>
                  </div>
                </div>
                <p style={{ fontSize: '14px', lineHeight: 1.6, margin: '12px 0' }}>{post.content.slice(0, 200)}{post.content.length > 200 ? '…' : ''}</p>
                <div style={{ display: 'flex', gap: 16, padding: '10px 0', borderTop: '1px solid var(--color-border)', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                  <span>❤️ {post.likes}</span>
                  <span>💬 {post.comments}</span>
                  <span>↗ {post.shares}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Members tab */}
        {activeTab === 'members' && (
          <div className={styles.membersGrid}>
            {mockUsers.map(u => (
              <div key={u.id} className={`${styles.memberCard} card`}>
                <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '20px', margin: '0 auto 12px' }}>{u.initials}</div>
                <div style={{ fontWeight: 700, fontSize: '14px', textAlign: 'center' }}>
                  <Link href={ROUTES.profile(u.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{u.name}</Link>
                  {u.isVerified && <span className="verified-badge" style={{ marginLeft: 4 }}>✓</span>}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', textAlign: 'center', margin: '4px 0 8px' }}>{u.city}</div>
                <div style={{ display: 'flex', gap: 5, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {u.teaches.slice(0, 2).map(s => <span key={s} className="chip" style={{ fontSize: '10px' }}>{s}</span>)}
                </div>
                <Link href={ROUTES.skillSwaps} className="btn btn-saffron btn-sm btn-full" style={{ marginTop: 12 }}>
                  <Zap size={12} /> Swap
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* About tab */}
        {activeTab === 'about' && (
          <div className={`${styles.aboutCard} card`}>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>About this group</h3>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--color-text-secondary)' }}>{group.description}</p>
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, fontSize: '14px' }}><Users size={16} style={{ color: 'var(--color-primary)' }} /> {group.members.toLocaleString('en-IN')} members</div>
              <div style={{ display: 'flex', gap: 10, fontSize: '14px' }}>{group.isPrivate ? <Lock size={16} style={{ color: 'var(--color-red)' }} /> : <Globe size={16} style={{ color: 'var(--color-teal)' }} />} {group.isPrivate ? 'Private — members must be approved' : 'Public — anyone can join'}</div>
              <div style={{ display: 'flex', gap: 10, fontSize: '14px' }}><BookOpen size={16} style={{ color: 'var(--color-saffron)' }} /> {group.category}</div>
            </div>
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Tags</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {group.tags.map(t => <span key={t} className="chip">{t}</span>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GroupsPage() {
  const [activeTab, setActiveTab] = useState<GroupTab>('my-groups');
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [joinedIds, setJoinedIds] = useState<string[]>(['g1', 'g2']);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  const myGroups = groups.filter(g => joinedIds.includes(g.id));
  const discoverGroups = groups.filter(g => !joinedIds.includes(g.id));

  const handleJoin = (id: string) => setJoinedIds(j => [...j, id]);

  const displayGroups = (activeTab === 'my-groups' ? myGroups : discoverGroups)
    .filter(g => category === 'All' || g.category === category)
    .filter(g => !searchQuery || g.name.toLowerCase().includes(searchQuery.toLowerCase()) || g.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));

  if (selectedGroup) {
    return (
      <AuthGuard title="Sign in to view Growly Groups" description="Join communities, discussions, and topic study circles after signing in.">
        <AppShell>
          <div style={{ padding: 'var(--space-6)', maxWidth: '860px', margin: '0 auto' }}>
            <button className={styles.backBtn} onClick={() => setSelectedGroup(null)}>
              ← Back to groups
            </button>
            <GroupDetail group={selectedGroup} />
          </div>
        </AppShell>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard title="Sign in to view Growly Groups" description="Join communities, discussions, and topic study circles after signing in.">
      <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <h1 className={styles.pageTitle}>Groups</h1>
              <p className={styles.pageSub}>Communities built around skills, cities, and interests</p>
            </div>
            <button className="btn btn-primary btn-sm">
              <Plus size={14} /> Create group
            </button>
          </div>

          <div className="tabs" style={{ marginTop: 20 }}>
            <button className={`tab-item ${activeTab === 'my-groups' ? 'active' : ''}`} onClick={() => setActiveTab('my-groups')}>
              My groups <span style={{ background: 'var(--color-primary)', color: 'white', borderRadius: '999px', fontSize: '10px', padding: '1px 6px', marginLeft: 4 }}>{myGroups.length}</span>
            </button>
            <button className={`tab-item ${activeTab === 'discover' ? 'active' : ''}`} onClick={() => setActiveTab('discover')}>
              Discover
            </button>
            <button className={`tab-item ${activeTab === 'invited' ? 'active' : ''}`} onClick={() => setActiveTab('invited')}>
              Invited
            </button>
          </div>
        </div>

        <div className={styles.inner}>
          {/* Filters */}
          <div className={styles.filterRow}>
            <div className={styles.searchInput}>
              <Search size={15} style={{ color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                placeholder="Search groups…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '14px', flex: 1, fontFamily: 'var(--font-sans)', color: 'var(--color-text)' }}
              />
            </div>
            <div className={styles.catPills}>
              {categories.map(cat => (
                <button key={cat} className={`${styles.catPill} ${category === cat ? styles.catPillActive : ''}`} onClick={() => setCategory(cat)}>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {displayGroups.length === 0 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-16) 0', color: 'var(--color-text-muted)' }}>
              <Users size={48} style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontWeight: 700 }}>
                {activeTab === 'my-groups' ? 'You haven\'t joined any groups yet' : 'No groups found'}
              </h3>
              <p style={{ marginTop: 8 }}>
                {activeTab === 'my-groups' ? (
                  <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setActiveTab('discover')}>Discover groups</button>
                ) : 'Try a different search or category'}
              </p>
            </div>
          )}

          <div className={styles.groupGrid}>
            {displayGroups.map(group => (
              <div key={group.id} onClick={() => setSelectedGroup(group)} style={{ cursor: 'pointer' }}>
                <GroupCard group={{ ...group, isJoined: joinedIds.includes(group.id) }} onJoin={handleJoin} />
              </div>
            ))}
          </div>
        </div>
      </div>
      </AppShell>
    </AuthGuard>
  );
}
