'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Plus, Users, CheckSquare, Calendar,
  TrendingUp, Clock, Building2, Zap
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockWorkspace, mockTasks, mockUsers } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const statusColors: Record<string, string> = {
  todo: 'var(--color-text-muted)',
  inprogress: 'var(--color-saffron)',
  review: 'var(--color-primary)',
  done: 'var(--color-teal)',
};
const statusLabels: Record<string, string> = {
  todo: 'To Do',
  inprogress: 'In Progress',
  review: 'In Review',
  done: 'Done',
};
const priorityColors: Record<string, string> = {
  low: 'var(--color-teal)',
  medium: 'var(--color-saffron)',
  high: 'var(--color-red)',
};

function KanbanBoard() {
  const cols: Array<'todo' | 'inprogress' | 'review' | 'done'> = ['todo', 'inprogress', 'review', 'done'];
  const tasksByCol = (col: string) => mockTasks.filter(t => t.status === col);

  return (
    <div className={styles.kanban}>
      {cols.map(col => (
        <div key={col} className={styles.kanbanCol}>
          <div className={styles.kanbanColHeader} style={{ borderTopColor: statusColors[col] }}>
            <span style={{ fontWeight: 700, fontSize: '14px', color: statusColors[col] }}>{statusLabels[col]}</span>
            <span className="badge badge-neutral">{tasksByCol(col).length}</span>
          </div>
          <div className={styles.kanbanCards}>
            {tasksByCol(col).map(task => (
              <div key={task.id} className={`${styles.taskCard} card card-hoverable`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span className="chip" style={{ fontSize: '10px', borderColor: priorityColors[task.priority], color: priorityColors[task.priority] }}>
                    {task.priority}
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>📅 {task.deadline}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text)', marginBottom: 8, lineHeight: 1.3 }}>{task.title}</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 10, lineHeight: 1.4 }}>{task.description}</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
                  {task.tags.map(t => <span key={t} className="chip" style={{ fontSize: '10px' }}>{t}</span>)}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div className="avatar avatar-xs" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '8px' }}>{task.assignee.initials}</div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{task.assignee.name}</span>
                </div>
              </div>
            ))}
            <button className={styles.addTaskBtn}>
              <Plus size={14} /> Add task
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function WorkPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'chat' | 'meetings' | 'members'>('overview');
  const ws = mockWorkspace;
  const doneTasks = ws.tasks.filter(t => t.status === 'done').length;
  const totalTasks = ws.tasks.length;

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Page header */}
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderInner}>
            <div className={styles.workspaceInfo}>
              <div className={styles.companyBadge}>
                <Building2 size={16} /> {ws.company}
                <span className="badge badge-teal">✓ Verified</span>
              </div>
              <h1 className={styles.wsName}>{ws.name}</h1>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: 4 }}>{ws.description}</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
              <Link href={ROUTES.workspace(ws.id)} className="btn btn-teal btn-sm">
                Open workspace
              </Link>
              <button className="btn btn-outline btn-sm">
                <Plus size={14} /> New workspace
              </button>
              <button className="btn btn-primary btn-sm">
                <Zap size={14} /> AI Summary
              </button>
            </div>
          </div>

          {/* Workspace tabs */}
          <div className="tabs" style={{ marginTop: 16 }}>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'tasks', label: `Tasks (${totalTasks})` },
              { id: 'chat', label: 'Chat' },
              { id: 'meetings', label: 'Meetings' },
              { id: 'members', label: `Members (${ws.members.length})` },
            ].map(tab => (
              <button key={tab.id} className={`tab-item ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id as typeof activeTab)}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          {/* Overview tab */}
          {activeTab === 'overview' && (
            <div className={styles.overview}>
              {/* Stats row */}
              <div className={styles.statsRow}>
                {[
                  { icon: <TrendingUp size={20} style={{ color: 'var(--color-teal)' }} />, label: 'Overall progress', value: `${ws.progress}%`, sub: ws.stage },
                  { icon: <CheckSquare size={20} style={{ color: 'var(--color-primary)' }} />, label: 'Tasks complete', value: `${doneTasks}/${totalTasks}`, sub: `${totalTasks - doneTasks} remaining` },
                  { icon: <Clock size={20} style={{ color: 'var(--color-saffron)' }} />, label: 'Deadline', value: ws.deadline, sub: 'On track' },
                  { icon: <Users size={20} style={{ color: 'var(--color-primary)' }} />, label: 'Team members', value: ws.members.length, sub: 'All active' },
                ].map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    {stat.icon}
                    <div className={styles.statLabel}>{stat.label}</div>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statSub}>{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Progress bar */}
              <div className={`${styles.progressSection} card`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontWeight: 700 }}>{ws.stage}</span>
                  <span style={{ fontSize: '14px', color: 'var(--color-teal)', fontWeight: 700 }}>{ws.progress}% complete</span>
                </div>
                <div className="progress-bar" style={{ height: 10 }}>
                  <div className="progress-fill progress-teal" style={{ width: `${ws.progress}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  <span>Started Nov 1</span>
                  <span>Deadline: {ws.deadline}</span>
                </div>
              </div>

              {/* Two-col layout */}
              <div className={styles.overviewGrid}>
                {/* Recent tasks */}
                <div className={`${styles.recentTasks} card`}>
                  <div className={styles.sectionHeader}>
                    <h3>Recent tasks</h3>
                    <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('tasks')}>View all →</button>
                  </div>
                  {ws.tasks.slice(0, 4).map(task => (
                    <div key={task.id} className={styles.taskRow}>
                      <div
                        className={styles.taskStatusDot}
                        style={{ background: statusColors[task.status] }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text)' }}>{task.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: 2 }}>
                          {statusLabels[task.status]} · Due {task.deadline} · {task.assignee.name}
                        </div>
                      </div>
                      <span className="chip" style={{ fontSize: '10px', borderColor: priorityColors[task.priority], color: priorityColors[task.priority] }}>
                        {task.priority}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Team */}
                <div className={`${styles.teamCard} card`}>
                  <div className={styles.sectionHeader}>
                    <h3>Team</h3>
                    <button className="btn btn-ghost btn-sm">Manage →</button>
                  </div>
                  {ws.members.map(m => (
                    <div key={m.id} className={styles.memberRow}>
                      <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{m.initials}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{m.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{m.teaches[0]}</div>
                      </div>
                      <div className={styles.onlineDot} style={{ background: m.online ? 'var(--color-teal)' : 'var(--color-border)', borderColor: 'var(--color-bg-elevated)' }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tasks tab */}
          {activeTab === 'tasks' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Task Board</h2>
                  <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>{doneTasks}/{totalTasks} tasks complete</p>
                </div>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> Add task</button>
              </div>
              <KanbanBoard />
            </div>
          )}

          {/* Chat tab */}
          {activeTab === 'chat' && (
            <div className={styles.chatSection}>
              <div className={styles.chatSidebar}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-border)', fontWeight: 700, fontSize: '14px' }}>Channels</div>
                {['#general', '#dev-updates', '#design', '#announcements'].map(ch => (
                  <div key={ch} className={styles.chatChannel}>
                    <span style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>{ch}</span>
                  </div>
                ))}
              </div>
              <div className={styles.chatMain}>
                <div className={styles.chatMessages}>
                  {[
                    { from: mockUsers[0], msg: 'Dashboard designs look great! Ready for dev handoff?', time: '2:30 PM' },
                    { from: mockUsers[5], msg: 'AWS IoT Core pipeline is set up. Testing now.', time: '2:45 PM' },
                    { from: mockUsers[3], msg: 'PRD updated with the new sensor specs. Please review.', time: '3:00 PM' },
                    { from: mockUsers[4], msg: 'ML model accuracy at 87%. Will improve with more data.', time: '3:15 PM' },
                  ].map((m, i) => (
                    <div key={i} className={styles.chatMsg}>
                      <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{m.from.initials}</div>
                      <div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700 }}>{m.from.name}</span>
                          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{m.time}</span>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--color-text)', marginTop: 2 }}>{m.msg}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className={styles.chatInput}>
                  <input type="text" className="form-input" placeholder="Message #general…" style={{ flex: 1 }} />
                  <button className="btn btn-primary btn-sm">Send</button>
                </div>
              </div>
            </div>
          )}

          {/* Members tab */}
          {activeTab === 'members' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Team Members ({ws.members.length})</h2>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> Invite member</button>
              </div>
              <div className={styles.membersGrid}>
                {ws.members.map(m => (
                  <div key={m.id} className={`${styles.memberCard} card`}>
                    <div style={{ position: 'relative', display: 'inline-block', marginBottom: 12 }}>
                      <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '24px' }}>{m.initials}</div>
                      {m.online && <div className={styles.onlineDot} style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid var(--color-bg-elevated)' }} />}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '15px' }}>{m.name}</div>
                    {m.isVerified && <span className="badge badge-teal" style={{ marginTop: 4 }}>✓ Verified</span>}
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '6px 0 10px' }}>{m.city}</div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                      {m.teaches.slice(0, 2).map(s => <span key={s} className="chip" style={{ fontSize: '11px' }}>{s}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Meetings tab */}
          {activeTab === 'meetings' && (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <Calendar size={40} style={{ margin: '0 auto 12px', color: 'var(--color-text-muted)' }} />
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: 8 }}>Meetings</h2>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>No meetings scheduled yet. Start a quick video call or schedule one.</p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button className="btn btn-primary">📹 Start video meeting</button>
                <button className="btn btn-outline">📅 Schedule meeting</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
