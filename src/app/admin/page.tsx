'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users, Zap, BookOpen, Radio, Briefcase, AlertTriangle,
  CheckCircle, XCircle, Shield, Bell, Eye, Ban, Flag,
  BarChart2, Download, Search, ChevronRight, ArrowUp, ArrowDown,
  RefreshCw, Globe, Star, Award, Database, Server, Activity
} from 'lucide-react';
import { mockUsers, mockPosts, mockWebinars, mockCourses } from '@/lib/mockData';
import AuthGuard from '@/components/ui/AuthGuard';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type AdminTab = 'overview' | 'users' | 'content' | 'swaps' | 'reports' | 'platform';

const statCards = [
  { label: 'Total users', value: '48,291', change: '+12.4%', up: true, icon: <Users size={20} />, color: 'var(--color-primary)' },
  { label: 'Active swaps', value: '1,842', change: '+8.2%', up: true, icon: <Zap size={20} />, color: 'var(--color-saffron)' },
  { label: 'Live sessions', value: '37', change: '+3', up: true, icon: <Radio size={20} />, color: 'var(--color-red)' },
  { label: 'Courses enrolled', value: '12,490', change: '+22.1%', up: true, icon: <BookOpen size={20} />, color: 'var(--color-teal)' },
  { label: 'Revenue (MTD)', value: '₹8.4L', change: '+18.6%', up: true, icon: <BarChart2 size={20} />, color: 'var(--color-saffron-dark)' },
  { label: 'Flagged content', value: '14', change: '-3', up: false, icon: <Flag size={20} />, color: 'var(--color-red)' },
  { label: 'Avg session rating', value: '4.72★', change: '+0.08', up: true, icon: <Star size={20} />, color: 'var(--color-saffron)' },
  { label: 'Platform uptime', value: '99.98%', change: '30d', up: true, icon: <Server size={20} />, color: 'var(--color-teal)' },
];

const recentUsers = mockUsers.map((u, i) => ({
  ...u,
  joined: ['2 min ago', '15 min ago', '1 hr ago', '3 hr ago', '5 hr ago'][i] ?? '1 day ago',
  status: ['active', 'active', 'active', 'suspended', 'active'][i] ?? 'active',
  swaps: [12, 8, 24, 3, 17][i] ?? 5,
  revenue: ['₹2,400', '₹1,600', '₹4,800', '₹600', '₹3,400'][i] ?? '₹0',
}));

const flaggedContent = [
  { id: 'f1', type: 'post', author: mockUsers[3], content: 'Post content that was reported for misinformation about skill levels…', reason: 'Misleading', reports: 4, time: '2 hours ago' },
  { id: 'f2', type: 'review', author: mockUsers[1], content: 'Fake review with 5 stars for a session that never happened.', reason: 'Fake review', reports: 2, time: '5 hours ago' },
  { id: 'f3', type: 'profile', author: mockUsers[2], content: 'Profile claiming false credentials and unverified skill certifications.', reason: 'False credentials', reports: 7, time: '1 day ago' },
];

const systemLogs = [
  { level: 'info', message: 'User demo-student logged in from new device (Mobile, Chrome)', time: '2 min ago' },
  { level: 'warn', message: 'Payment gateway timeout — retried successfully (3rd attempt)', time: '8 min ago' },
  { level: 'info', message: 'New swap session started: sess-004 (React ↔ Figma)', time: '12 min ago' },
  { level: 'error', message: 'Email delivery failed for notification batch #2871', time: '25 min ago' },
  { level: 'info', message: 'Course "React Bootcamp" published by educator Priya Nair', time: '32 min ago' },
  { level: 'info', message: 'Webinar "ML Fundamentals" ended — 142 attendees, avg rating 4.6', time: '1 hr ago' },
  { level: 'warn', message: 'High memory usage detected on worker-3 (87% RSS)', time: '1 hr ago' },
  { level: 'info', message: 'Scheduled data export completed — 48,291 user records', time: '2 hr ago' },
];

const growthData = [
  { month: 'Jul', users: 28400, swaps: 980 },
  { month: 'Aug', users: 31200, swaps: 1120 },
  { month: 'Sep', users: 35600, swaps: 1340 },
  { month: 'Oct', users: 39100, swaps: 1510 },
  { month: 'Nov', users: 44200, swaps: 1690 },
  { month: 'Dec', users: 48291, swaps: 1842 },
];

function MiniChart({ data, field, color }: { data: typeof growthData; field: 'users' | 'swaps'; color: string }) {
  const max = Math.max(...data.map(d => d[field]));
  const min = Math.min(...data.map(d => d[field]));
  const range = max - min;
  const h = 50;
  const w = 160;
  const pts = data.map((d, i) => `${(i / (data.length - 1)) * w},${h - ((d[field] - min) / range) * h}`).join(' ');
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <polyline fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" points={pts} />
      {data.map((d, i) => (
        <circle key={i} cx={(i / (data.length - 1)) * w} cy={h - ((d[field] - min) / range) * h} r={3} fill={color} />
      ))}
    </svg>
  );
}

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [dismissedFlags, setDismissedFlags] = useState<string[]>([]);

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart2 size={16} /> },
    { id: 'users', label: 'Users', icon: <Users size={16} /> },
    { id: 'content', label: 'Content', icon: <Eye size={16} /> },
    { id: 'swaps', label: 'Swaps', icon: <Zap size={16} /> },
    { id: 'reports', label: 'Reports', icon: <Flag size={16} /> },
    { id: 'platform', label: 'Platform', icon: <Server size={16} /> },
  ];

  const filteredUsers = recentUsers.filter(u =>
    !userSearch || u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <AuthGuard standalone title="Sign in to access Admin" description="Platform administration requires an authenticated session.">
      <div className={styles.adminLayout}>
      {/* Admin sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <Shield size={20} style={{ color: 'var(--color-saffron)' }} />
          <span>Growly Admin</span>
        </div>
        <nav className={styles.sidebarNav}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`${styles.sidebarItem} ${activeTab === tab.id ? styles.sidebarItemActive : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon} {tab.label}
              {tab.id === 'reports' && <span className={styles.reportBadge}>{flaggedContent.length - dismissedFlags.length}</span>}
            </button>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <Link href={ROUTES.home} className={styles.exitAdmin}>← Exit admin</Link>
        </div>
      </aside>

      {/* Main content */}
      <main className={styles.adminMain}>
        {/* Topbar */}
        <div className={styles.adminTopBar}>
          <h1 className={styles.adminTitle}>
            {tabs.find(t => t.id === activeTab)?.label}
          </h1>
          <div className={styles.adminTopActions}>
            <button className="btn btn-ghost btn-sm"><RefreshCw size={14} /> Refresh</button>
            <button className="btn btn-outline btn-sm"><Download size={14} /> Export</button>
            <div className={styles.adminUser}>
              <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>
                {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? 'AD'}
              </div>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>{user?.name ?? 'Admin'}</span>
            </div>
          </div>
        </div>

        <div className={styles.adminContent}>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div>
              {/* Stats grid */}
              <div className={styles.statsGrid}>
                {statCards.map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    <div className={styles.statIcon} style={{ background: stat.color + '20', color: stat.color }}>
                      {stat.icon}
                    </div>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statLabel}>{stat.label}</div>
                    <div className={`${styles.statChange} ${stat.up ? styles.statUp : styles.statDown}`}>
                      {stat.up ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                      {stat.change}
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className={styles.chartsRow}>
                <div className={`${styles.chartCard} card`}>
                  <div className={styles.chartHeader}>
                    <h3>User growth</h3>
                    <span className="badge badge-teal">+12.4% this month</span>
                  </div>
                  <div className={styles.chartArea}>
                    <MiniChart data={growthData} field="users" color="var(--color-primary)" />
                    <div className={styles.chartLabels}>
                      {growthData.map(d => <span key={d.month}>{d.month}</span>)}
                    </div>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: 12 }}>
                    Total: <strong style={{ color: 'var(--color-text)' }}>48,291 users</strong>
                  </div>
                </div>
                <div className={`${styles.chartCard} card`}>
                  <div className={styles.chartHeader}>
                    <h3>Swap sessions</h3>
                    <span className="badge badge-saffron">+8.2% this month</span>
                  </div>
                  <div className={styles.chartArea}>
                    <MiniChart data={growthData} field="swaps" color="var(--color-saffron)" />
                    <div className={styles.chartLabels}>
                      {growthData.map(d => <span key={d.month}>{d.month}</span>)}
                    </div>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: 12 }}>
                    Total: <strong style={{ color: 'var(--color-text)' }}>1,842 active swaps</strong>
                  </div>
                </div>
                <div className={`${styles.chartCard} card`}>
                  <div className={styles.chartHeader}><h3>Top skills</h3></div>
                  {[
                    { skill: 'React', count: 1420, pct: 85 },
                    { skill: 'Machine Learning', count: 1280, pct: 76 },
                    { skill: 'Figma', count: 1090, pct: 65 },
                    { skill: 'Python', count: 980, pct: 58 },
                    { skill: 'AWS', count: 760, pct: 45 },
                  ].map(s => (
                    <div key={s.skill} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600 }}>{s.skill}</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>{s.count.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill progress-teal" style={{ width: `${s.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent flagged */}
              {flaggedContent.filter(f => !dismissedFlags.includes(f.id)).length > 0 && (
                <div className={`${styles.alertCard} card`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                    <AlertTriangle size={18} style={{ color: 'var(--color-saffron)' }} />
                    <h3 style={{ fontWeight: 700 }}>Needs review ({flaggedContent.filter(f => !dismissedFlags.includes(f.id)).length})</h3>
                  </div>
                  {flaggedContent.filter(f => !dismissedFlags.includes(f.id)).slice(0, 2).map(f => (
                    <div key={f.id} className={styles.flagRow}>
                      <div className={styles.flagBadge} style={{ background: 'var(--color-red-subtle)', color: 'var(--color-red)', border: '1px solid var(--color-red)' }}>
                        <Flag size={12} /> {f.reason}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{f.author.name} · {f.type}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 2 }}>{f.content.slice(0, 80)}…</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <button className="btn btn-teal btn-sm" onClick={() => setDismissedFlags(d => [...d, f.id])}>
                          <CheckCircle size={13} /> Approve
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDismissedFlags(d => [...d, f.id])}>
                          <XCircle size={13} /> Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('reports')} style={{ marginTop: 8 }}>
                    View all reports <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {activeTab === 'users' && (
            <div>
              <div className={styles.tableHeader}>
                <div className={styles.searchInput}>
                  <Search size={15} />
                  <input type="text" placeholder="Search users…" value={userSearch} onChange={e => setUserSearch(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', flex: 1, fontFamily: 'var(--font-sans)', fontSize: '14px' }} />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="form-input" style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}>
                    <option>All roles</option><option>Personal</option><option>Educator</option><option>Company Admin</option>
                  </select>
                  <select className="form-input" style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}>
                    <option>All status</option><option>Active</option><option>Suspended</option>
                  </select>
                </div>
              </div>
              <div className={`${styles.table} card`}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th className={styles.th}>User</th>
                      <th className={styles.th}>City</th>
                      <th className={styles.th}>Swaps</th>
                      <th className={styles.th}>Revenue</th>
                      <th className={styles.th}>Status</th>
                      <th className={styles.th}>Joined</th>
                      <th className={styles.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(u => (
                      <tr key={u.id} className={styles.tr}>
                        <td className={styles.td}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{u.initials}</div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '13px' }}>{u.name} {u.isVerified && <span className="verified-badge">✓</span>}</div>
                              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{u.id}@hunar.in</div>
                            </div>
                          </div>
                        </td>
                        <td className={styles.td} style={{ fontSize: '13px' }}>{u.city}</td>
                        <td className={styles.td} style={{ fontSize: '13px', fontWeight: 700 }}>{u.swaps}</td>
                        <td className={styles.td} style={{ fontSize: '13px', color: 'var(--color-teal)', fontWeight: 600 }}>{u.revenue}</td>
                        <td className={styles.td}>
                          <span className={`badge ${u.status === 'active' ? 'badge-teal' : 'badge-red'}`}>
                            {u.status === 'active' ? '● Active' : '● Suspended'}
                          </span>
                        </td>
                        <td className={styles.td} style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{u.joined}</td>
                        <td className={styles.td}>
                          <div style={{ display: 'flex', gap: 5 }}>
                            <button className="btn btn-ghost btn-sm" title="View profile"><Eye size={13} /></button>
                            <button className="btn btn-ghost btn-sm" title="Message"><Bell size={13} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} title="Suspend"><Ban size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {activeTab === 'reports' && (
            <div>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginBottom: 4 }}>
                  {flaggedContent.filter(f => !dismissedFlags.includes(f.id)).length} pending reviews · {dismissedFlags.length} resolved
                </div>
              </div>
              {flaggedContent.filter(f => !dismissedFlags.includes(f.id)).map(f => (
                <div key={f.id} className={`${styles.reportCard} card`}>
                  <div className={styles.reportHeader}>
                    <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>{f.author.initials}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>{f.author.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{f.time} · {f.type}</div>
                    </div>
                    <span className="badge badge-red"><Flag size={11} /> {f.reason}</span>
                    <span style={{ fontSize: '12px', color: 'var(--color-red)', fontWeight: 700 }}>{f.reports} reports</span>
                  </div>
                  <div className={styles.reportContent}>&quot;{f.content}&quot;</div>
                  <div className={styles.reportActions}>
                    <button className="btn btn-teal" onClick={() => setDismissedFlags(d => [...d, f.id])}>
                      <CheckCircle size={15} /> Approve — keep content
                    </button>
                    <button className="btn btn-outline" onClick={() => setDismissedFlags(d => [...d, f.id])}>
                      Edit & warn user
                    </button>
                    <button className="btn btn-danger" onClick={() => setDismissedFlags(d => [...d, f.id])}>
                      <XCircle size={15} /> Remove content
                    </button>
                    <button className="btn btn-ghost" style={{ color: 'var(--color-red)' }} onClick={() => setDismissedFlags(d => [...d, f.id])}>
                      <Ban size={15} /> Suspend user
                    </button>
                  </div>
                </div>
              ))}
              {flaggedContent.filter(f => !dismissedFlags.includes(f.id)).length === 0 && (
                <div className={styles.emptyReports}>
                  <CheckCircle size={48} style={{ color: 'var(--color-teal)', margin: '0 auto 16px' }} />
                  <h3>All clear!</h3>
                  <p>No pending reports to review.</p>
                </div>
              )}
            </div>
          )}

          {/* PLATFORM */}
          {activeTab === 'platform' && (
            <div>
              <div className={styles.platformGrid}>
                {[
                  { label: 'API latency', value: '48ms', status: 'good', icon: <Activity size={16} /> },
                  { label: 'DB connections', value: '142 / 500', status: 'good', icon: <Database size={16} /> },
                  { label: 'Worker memory', value: '87% RSS', status: 'warn', icon: <Server size={16} /> },
                  { label: 'Email delivery', value: '98.2%', status: 'good', icon: <Bell size={16} /> },
                  { label: 'Video infra', value: 'Operational', status: 'good', icon: <Globe size={16} /> },
                  { label: 'Storage used', value: '2.4 TB / 10 TB', status: 'good', icon: <Database size={16} /> },
                ].map(item => (
                  <div key={item.label} className={`${styles.platformCard} card`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-text-muted)' }}>{item.icon} {item.label}</div>
                      <div className={`${styles.statusDot} ${item.status === 'good' ? styles.statusGood : styles.statusWarn}`} />
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-text)' }}>{item.value}</div>
                  </div>
                ))}
              </div>

              <div className={`${styles.logsCard} card`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontWeight: 700 }}>System logs</h3>
                  <button className="btn btn-ghost btn-sm"><RefreshCw size={13} /> Refresh</button>
                </div>
                <div className={styles.logsList}>
                  {systemLogs.map((log, i) => (
                    <div key={i} className={`${styles.logRow} ${log.level === 'error' ? styles.logError : log.level === 'warn' ? styles.logWarn : ''}`}>
                      <span className={styles.logLevel}>{log.level.toUpperCase()}</span>
                      <span className={styles.logMsg}>{log.message}</span>
                      <span className={styles.logTime}>{log.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CONTENT */}
          {activeTab === 'content' && (
            <div>
              <div className={`${styles.statsGrid} responsive-grid-4`} style={{ gridTemplateColumns: undefined }}>
                {[
                  { label: 'Total posts', value: mockPosts.length.toString(), icon: <Eye size={18} />, color: 'var(--color-primary)' },
                  { label: 'Live webinars', value: mockWebinars.filter(w => w.isLive).length.toString(), icon: <Radio size={18} />, color: 'var(--color-red)' },
                  { label: 'Published courses', value: mockCourses.length.toString(), icon: <BookOpen size={18} />, color: 'var(--color-teal)' },
                  { label: 'Active workspaces', value: '24', icon: <Briefcase size={18} />, color: 'var(--color-saffron)' },
                ].map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    <div className={styles.statIcon} style={{ background: stat.color + '20', color: stat.color }}>{stat.icon}</div>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statLabel}>{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className={`card ${styles.table}`} style={{ marginTop: 20 }}>
                <div style={{ padding: 'var(--space-5)', borderBottom: '1px solid var(--color-border)', fontWeight: 700, fontSize: '14px' }}>Recent posts</div>
                {mockPosts.slice(0, 5).map(post => (
                  <div key={post.id} className={styles.contentRow}>
                    <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{post.author.initials}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{post.author.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.content.slice(0, 100)}</div>
                    </div>
                    <span className={`badge badge-${post.type === 'sponsored' ? 'saffron' : 'neutral'}`}>{post.type}</span>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{post.time}</span>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button className="btn btn-ghost btn-sm"><Eye size={13} /></button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }}><XCircle size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SWAPS */}
          {activeTab === 'swaps' && (
            <div>
              <div className={`${styles.statsGrid} responsive-grid-4`} style={{ gridTemplateColumns: undefined }}>
                {[
                  { label: 'Active swaps', value: '1,842', icon: <Zap size={18} />, color: 'var(--color-saffron)' },
                  { label: 'Completed today', value: '89', icon: <CheckCircle size={18} />, color: 'var(--color-teal)' },
                  { label: 'Avg session rating', value: '4.72', icon: <Star size={18} />, color: 'var(--color-saffron)' },
                  { label: 'Credits circulated', value: '12,490', icon: <Award size={18} />, color: 'var(--color-primary)' },
                ].map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    <div className={styles.statIcon} style={{ background: stat.color + '20', color: stat.color }}>{stat.icon}</div>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statLabel}>{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className={`card`} style={{ marginTop: 20, padding: 'var(--space-5)' }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Top skill pairs swapped</h3>
                {[
                  { a: 'React', b: 'Machine Learning', count: 342, pct: 90 },
                  { a: 'Figma', b: 'React', count: 289, pct: 76 },
                  { a: 'Python', b: 'AWS', count: 198, pct: 52 },
                  { a: 'TypeScript', b: 'Figma', count: 167, pct: 44 },
                  { a: 'Node.js', b: 'Product Management', count: 134, pct: 35 },
                ].map(pair => (
                  <div key={pair.a + pair.b} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 5, alignItems: 'center' }}>
                      <span style={{ fontWeight: 600 }}>{pair.a} ↔ {pair.b}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>{pair.count} swaps</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill progress-saffron" style={{ width: `${pair.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      </div>
    </AuthGuard>
  );
}
