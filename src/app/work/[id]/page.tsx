'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, BarChart3, Building2, Calendar, CheckSquare, ChevronRight,
  Clock, Download, FolderKanban, MessageSquare, Plus, Target, Users,
  X, Zap, CheckCircle2, Circle, ExternalLink, TrendingUp,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import {
  mockWorkspace, mockWorkspaceExtras, mockWorkspaces,
} from '@/lib/mockData';
import type { MockDocument, MockMilestone } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type Tab = 'overview' | 'milestones' | 'polls' | 'documents' | 'activity';

const statusColor: Record<MockMilestone['status'], string> = {
  done: 'var(--color-teal)',
  active: 'var(--color-saffron)',
  upcoming: 'var(--color-border-strong)',
};
const statusLabel: Record<MockMilestone['status'], string> = {
  done: 'Complete',
  active: 'In progress',
  upcoming: 'Upcoming',
};

const docIcon: Record<MockDocument['type'], string> = {
  doc: '📄',
  sheet: '📊',
  design: '🎨',
  pdf: '📕',
};

export default function WorkspaceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const workspace = useMemo(
    () => mockWorkspaces.find(w => w.id === params.id) ?? mockWorkspace,
    [params.id],
  );
  const extras = mockWorkspaceExtras[workspace.id] ?? mockWorkspaceExtras.ws1;

  const [tab, setTab] = useState<Tab>('overview');
  const [votes, setVotes] = useState<Record<string, string>>(
    () => Object.fromEntries(extras.polls.filter(p => p.votedOptionId).map(p => [p.id, p.votedOptionId as string])),
  );
  const [previewDoc, setPreviewDoc] = useState<MockDocument | null>(null);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { from: 'Priya Nair', text: 'Welcome to the workspace! Start with the milestone plan.', time: '9:02 AM' },
    { from: 'Rahul Mehta', text: 'Polls are open for this week — please vote.', time: '9:15 AM' },
  ]);

  const doneTasks = workspace.tasks.filter(t => t.status === 'done').length;
  const completedMilestones = extras.milestones.filter(m => m.status === 'done').length;

  const sendMessage = () => {
    if (!message.trim()) return;
    setMessages(m => [...m, {
      from: 'You',
      text: message.trim(),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    }]);
    setMessage('');
  };

  const vote = (pollId: string, optionId: string) => {
    if (votes[pollId]) return;
    setVotes(v => ({ ...v, [pollId]: optionId }));
  };

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div className={styles.topRow}>
              <Link href={ROUTES.work} className={styles.backLink}>
                <ArrowLeft size={15} /> All workspaces
              </Link>
              <div className={styles.switcherWrap}>
                <FolderKanban size={15} />
                <select
                  className={styles.switcher}
                  value={workspace.id}
                  onChange={e => router.push(`/work/${e.target.value}`)}
                  aria-label="Switch workspace"
                >
                  {mockWorkspaces.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.titleRow}>
              <div>
                <div className={styles.companyBadge}>
                  <Building2 size={16} /> {workspace.company}
                  <span className="badge badge-teal">✓ Verified</span>
                </div>
                <h1 className={styles.wsName}>{workspace.name}</h1>
                <p className={styles.wsDesc}>{workspace.description}</p>
              </div>
              <div className={styles.headerActions}>
                <button className="btn btn-outline btn-sm"><Plus size={14} /> Invite</button>
                <button className="btn btn-primary btn-sm"><Zap size={14} /> AI Summary</button>
              </div>
            </div>

            <div className={styles.headerStats}>
              <div className={styles.headerStat}>
                <span className={styles.headerStatLabel}>Progress</span>
                <span className={styles.headerStatValue}>{workspace.progress}%</span>
              </div>
              <div className={styles.headerStat}>
                <span className={styles.headerStatLabel}>Stage</span>
                <span className={styles.headerStatValueSm}>{workspace.stage}</span>
              </div>
              <div className={styles.headerStat}>
                <span className={styles.headerStatLabel}>Deadline</span>
                <span className={styles.headerStatValueSm}>{workspace.deadline}</span>
              </div>
              <div className={styles.headerStat}>
                <span className={styles.headerStatLabel}>Team</span>
                <span className={styles.headerStatValueSm}>{workspace.members.length} members</span>
              </div>
              <div className={styles.headerProgress}>
                <div className="progress-bar" style={{ height: 8 }}>
                  <div className="progress-fill progress-teal" style={{ width: `${workspace.progress}%` }} />
                </div>
              </div>
            </div>

            <div className="tabs" style={{ marginTop: 18 }}>
              {([
                { id: 'overview', label: 'Overview' },
                { id: 'milestones', label: `Milestones (${extras.milestones.length})` },
                { id: 'polls', label: `Decisions (${extras.polls.length})` },
                { id: 'documents', label: `Documents (${extras.documents.length})` },
                { id: 'activity', label: 'Activity' },
              ] as { id: Tab; label: string }[]).map(t => (
                <button key={t.id} className={`tab-item ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.inner}>
          {/* Overview */}
          {tab === 'overview' && (
            <div className={styles.overview}>
              <div className={styles.statsRow}>
                {[
                  { icon: <TrendingUp size={18} />, label: 'Overall progress', value: `${workspace.progress}%`, sub: workspace.stage, tone: 'teal' },
                  { icon: <CheckSquare size={18} />, label: 'Tasks complete', value: `${doneTasks}/${workspace.tasks.length}`, sub: `${workspace.tasks.length - doneTasks} remaining`, tone: 'primary' },
                  { icon: <Target size={18} />, label: 'Milestones', value: `${completedMilestones}/${extras.milestones.length}`, sub: 'On plan', tone: 'saffron' },
                  { icon: <Users size={18} />, label: 'Members', value: workspace.members.length, sub: 'All active', tone: 'primary' },
                ].map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    <span className={styles.statIcon} data-tone={stat.tone}>{stat.icon}</span>
                    <span className={styles.statLabel}>{stat.label}</span>
                    <span className={styles.statValue}>{stat.value}</span>
                    <span className={styles.statSub}>{stat.sub}</span>
                  </div>
                ))}
              </div>

              <div className={styles.overviewGrid}>
                <div className={`${styles.panel} card`}>
                  <div className={styles.panelHead}>
                    <h2>Upcoming milestones</h2>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab('milestones')}>View all <ChevronRight size={13} /></button>
                  </div>
                  {extras.milestones.filter(m => m.status !== 'done').slice(0, 3).map(m => (
                    <div key={m.id} className={styles.miniMilestone}>
                      <span className={styles.milestoneDot} style={{ background: statusColor[m.status] }} />
                      <div style={{ flex: 1 }}>
                        <div className={styles.miniTitle}>{m.title}</div>
                        <div className={styles.miniMeta}>{statusLabel[m.status]} · {m.date}</div>
                      </div>
                      <span className="badge badge-neutral">{m.tasksDone}/{m.tasksTotal}</span>
                    </div>
                  ))}
                  <button className="btn btn-outline btn-sm btn-full" style={{ marginTop: 12 }} onClick={() => setTab('milestones')}>
                    <Calendar size={13} /> Open timeline
                  </button>
                </div>

                <div className={`${styles.panel} card`}>
                  <div className={styles.panelHead}>
                    <h2>Team</h2>
                    <button className="btn btn-ghost btn-sm">Manage <ChevronRight size={13} /></button>
                  </div>
                  {workspace.members.slice(0, 5).map(m => (
                    <div key={m.id} className={styles.memberRow}>
                      <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>{m.initials}</div>
                      <div style={{ flex: 1 }}>
                        <div className={styles.memberName}>{m.name}</div>
                        <div className={styles.memberRole}>{m.teaches[0]}</div>
                      </div>
                      <span className={styles.onlineDot} style={{ background: m.online ? 'var(--color-teal)' : 'var(--color-border)' }} />
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.overviewGrid}>
                <div className={`${styles.panel} card`}>
                  <div className={styles.panelHead}>
                    <h2>Open decisions</h2>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab('polls')}>All polls <ChevronRight size={13} /></button>
                  </div>
                  {extras.polls.slice(0, 2).map(p => (
                    <div key={p.id} className={styles.miniPoll}>
                      <div className={styles.miniTitle}>{p.question}</div>
                      <div className={styles.miniMeta}>{votes[p.id] ? 'You voted' : 'Needs your vote'} · {p.endsIn}</div>
                    </div>
                  ))}
                  <button className="btn btn-outline btn-sm btn-full" style={{ marginTop: 8 }} onClick={() => setTab('polls')}>
                    <BarChart3 size={13} /> Open decisions
                  </button>
                </div>

                <div className={`${styles.panel} card`}>
                  <div className={styles.panelHead}>
                    <h2>Workspace chat</h2>
                    <span className="badge badge-teal">{workspace.members.filter(m => m.online).length} online</span>
                  </div>
                  <div className={styles.miniChat}>
                    {messages.slice(-3).map((m, i) => (
                      <div key={i} className={styles.miniChatRow}>
                        <MessageSquare size={13} />
                        <div>
                          <span className={styles.miniChatFrom}>{m.from}</span> {m.text}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={styles.miniChatInput}>
                    <input
                      className="form-input"
                      placeholder="Message the team…"
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    />
                    <button className="btn btn-primary btn-sm" onClick={sendMessage}>Send</button>
                  </div>
                </div>
              </div>

              <div className={`${styles.panel} card`}>
                <div className={styles.panelHead}>
                  <h2>Workspace health</h2>
                </div>
                <div className={styles.healthRow}>
                  {extras.health.map(h => (
                    <div key={h.label} className={styles.healthItem}>
                      <span className={styles.healthValue}>{h.value}</span>
                      <span className={styles.healthLabel}>{h.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Milestones timeline */}
          {tab === 'milestones' && (
            <div className={styles.section}>
              <div className={styles.sectionHead}>
                <div>
                  <h2>Milestones & timeline</h2>
                  <p>{completedMilestones} of {extras.milestones.length} milestones complete</p>
                </div>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> Add milestone</button>
              </div>

              <div className={styles.timeline}>
                {extras.milestones.map((m, i) => {
                  const pct = m.tasksTotal ? Math.round((m.tasksDone / m.tasksTotal) * 100) : 0;
                  return (
                    <div key={m.id} className={styles.timelineItem}>
                      <div className={styles.timelineRail}>
                        <span className={styles.timelineDot} style={{ background: statusColor[m.status] }}>
                          {m.status === 'done' ? <CheckCircle2 size={14} /> : <Circle size={12} />}
                        </span>
                        {i < extras.milestones.length - 1 && <span className={styles.timelineLine} />}
                      </div>
                      <div className={`${styles.milestoneCard} card`}>
                        <div className={styles.milestoneHead}>
                          <div>
                            <div className={styles.milestoneTitle}>{m.title}</div>
                            <div className={styles.milestoneDate}><Calendar size={12} /> {m.date}</div>
                          </div>
                          <span className={`badge ${m.status === 'done' ? 'badge-teal' : m.status === 'active' ? 'badge-saffron' : 'badge-neutral'}`}>
                            {statusLabel[m.status]}
                          </span>
                        </div>
                        <p className={styles.milestoneDesc}>{m.description}</p>
                        <div className={styles.milestoneProgress}>
                          <div className="progress-bar">
                            <div className="progress-fill progress-teal" style={{ width: `${pct}%` }} />
                          </div>
                          <span>{m.tasksDone}/{m.tasksTotal} tasks</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Decision polls */}
          {tab === 'polls' && (
            <div className={styles.section}>
              <div className={styles.sectionHead}>
                <div>
                  <h2>Decision polls</h2>
                  <p>Quick team decisions, with a clear audit trail.</p>
                </div>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> New poll</button>
              </div>

              {extras.polls.map(poll => {
                const myVote = votes[poll.id];
                const total = poll.options.reduce((s, o) => s + o.votes, 0) + (poll.votedOptionId ? 0 : myVote ? 1 : 0);
                const closed = poll.endsIn === 'Closed';
                return (
                  <div key={poll.id} className={`${styles.pollCard} card`}>
                    <div className={styles.pollCardHead}>
                      <div>
                        <div className={styles.pollQuestion}>{poll.question}</div>
                        <div className={styles.pollBy}>
                          by {poll.author.name} · <Clock size={11} /> {poll.endsIn}
                          {closed && <span className="badge badge-neutral">Closed</span>}
                        </div>
                      </div>
                      <span className="badge badge-neutral">{total} votes</span>
                    </div>

                    <div className={styles.pollOptions}>
                      {poll.options.map(opt => {
                        const optionVotes = opt.votes + (myVote === opt.id ? 1 : 0);
                        const pct = Math.round((optionVotes / Math.max(total, 1)) * 100);
                        const showResults = !!myVote || closed;
                        return (
                          <button
                            key={opt.id}
                            className={`${styles.pollOption} ${myVote === opt.id ? styles.pollOptionMine : ''}`}
                            onClick={() => vote(poll.id, opt.id)}
                            disabled={showResults}
                          >
                            <span className={styles.pollOptionMain}>
                              <span className={styles.pollRadio}>
                                {myVote === opt.id && <span className={styles.pollRadioFill} />}
                              </span>
                              {opt.label}
                            </span>
                            {showResults && <span className={styles.pollPct}>{pct}%</span>}
                            {showResults && <span className={styles.pollBar} style={{ width: `${pct}%` }} />}
                          </button>
                        );
                      })}
                    </div>
                    {myVote && (
                      <div className={styles.pollVoted}>
                        <CheckCircle2 size={14} /> Your vote is recorded. Results update as the team votes.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Documents */}
          {tab === 'documents' && (
            <div className={styles.section}>
              <div className={styles.sectionHead}>
                <div>
                  <h2>Shared documents</h2>
                  <p>Everything the team needs, in one place.</p>
                </div>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> Upload document</button>
              </div>

              <div className={`${styles.docTable} card`}>
                <div className={styles.docHeadRow}>
                  <span>Name</span>
                  <span>Updated</span>
                  <span>Size</span>
                  <span />
                </div>
                {extras.documents.map(doc => (
                  <button key={doc.id} className={styles.docRow} onClick={() => setPreviewDoc(doc)}>
                    <span className={styles.docName}>
                      <span className={styles.docEmoji}>{docIcon[doc.type]}</span>
                      <span>
                        <span className={styles.docTitle}>{doc.name}</span>
                        <span className={styles.docBy}>by {doc.updatedBy.name}</span>
                      </span>
                    </span>
                    <span className={styles.docMeta}>{doc.updated}</span>
                    <span className={styles.docMeta}>{doc.size}</span>
                    <span className={styles.docOpen}><ExternalLink size={14} /></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Activity */}
          {tab === 'activity' && (
            <div className={styles.section}>
              <div className={styles.sectionHead}>
                <div>
                  <h2>Activity log</h2>
                  <p>Who changed what, and when.</p>
                </div>
                <button className="btn btn-outline btn-sm"><Download size={13} /> Export</button>
              </div>

              <div className={`${styles.activityList} card`}>
                {extras.activity.map(item => (
                  <div key={item.id} className={styles.activityRow}>
                    <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>
                      {item.user.initials}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className={styles.activityText}>
                        <strong>{item.user.name}</strong> {item.action} <span>{item.target}</span>
                      </div>
                      <div className={styles.activityTime}>{item.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Document preview modal */}
      {previewDoc && (
        <div className={styles.modalOverlay} onClick={() => setPreviewDoc(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div>
                <div className={styles.modalTitle}>{previewDoc.name}</div>
                <div className={styles.modalMeta}>Updated {previewDoc.updated} by {previewDoc.updatedBy.name} · {previewDoc.size}</div>
              </div>
              <button className={styles.modalClose} onClick={() => setPreviewDoc(null)} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
            <div className={styles.docPreview}>
              <div className={styles.docPreviewIcon}>{docIcon[previewDoc.type]}</div>
              <div className={styles.docPreviewTitle}>{previewDoc.name}</div>
              <div className={styles.docPreviewLines}>
                <span /><span /><span style={{ width: '76%' }} /><span /><span style={{ width: '58%' }} />
              </div>
              <div className={styles.docPreviewNote}>Preview is mocked in this demo. Connect object storage to open the real file.</div>
            </div>
            <div className={styles.modalFooter}>
              <button className="btn btn-outline btn-sm" onClick={() => setPreviewDoc(null)}>Close</button>
              <button className="btn btn-primary btn-sm"><Download size={14} /> Download</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
