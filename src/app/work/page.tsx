'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle, Archive, ArrowRight, Bell, Building2, Calendar, Check,
  CheckSquare, Clock, FolderKanban, Globe, Inbox, Lock, LogOut, Mail,
  Plus, RefreshCw, RotateCcw, Search, Shield, Trash2, UserCheck, Users, X,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiDelete, apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatDate, priorityColor, relativeTime, taskStatusColor, taskStatusLabel } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import {
  WORKSPACE_CATEGORIES, WORKSPACE_PURPOSES,
  type DashboardDTO, type Paginated, type WorkspaceCategory, type WorkspaceDTO,
  type WorkspacePurpose, type WorkspaceVisibility,
} from '@/types/work';
import styles from './page.module.css';

type WorkTab = 'overview' | 'workspaces' | 'invitations' | 'requests';
type ScopeFilter = 'all' | 'my' | 'joined' | 'public' | 'archived';

const categoryLabel: Record<string, string> = {
  project: 'Project',
  learning: 'Learning',
  business: 'Business',
  community: 'Community',
  other: 'Other',
};

const purposeLabel: Record<string, string> = {
  'client-work': 'Client Work',
  'internal-team': 'Internal Team',
  'learning-group': 'Learning Group',
  community: 'Community',
  other: 'Other',
};

export default function WorkPage() {
  const { user, isLoading: authLoading, loginAsDemo } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<WorkTab>('overview');
  const [taskSubTab, setTaskSubTab] = useState<'assigned' | 'pending' | 'completed' | 'deadlines'>('assigned');
  const [teamSubTab, setTeamSubTab] = useState<'team' | 'activity' | 'notifications'>('team');
  const [notice, setNotice] = useState<NoticeState | null>(null);

  // Dashboard state
  const [dashboard, setDashboard] = useState<DashboardDTO | null>(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [dashError, setDashError] = useState<string | null>(null);

  // Directory / paginated workspaces state
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'createdAt' | 'name'>('updatedAt');
  const [page, setPage] = useState(1);
  const [wsList, setWsList] = useState<Paginated<WorkspaceDTO>>({
    items: [], page: 1, limit: 9, total: 0, totalPages: 1,
  });
  const [wsLoading, setWsLoading] = useState(false);

  // Create workspace modal
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<{
    name: string;
    description: string;
    category: WorkspaceCategory;
    purpose: WorkspacePurpose;
    visibility: WorkspaceVisibility;
    logoUrl: string;
  }>({
    name: '',
    description: '',
    category: 'project',
    purpose: 'internal-team',
    visibility: 'private',
    logoUrl: '',
  });

  // Join request modal
  const [joinTarget, setJoinTarget] = useState<WorkspaceDTO | null>(null);
  const [joinMessage, setJoinMessage] = useState('');
  const [joining, setJoining] = useState(false);

  // Token accept
  const [inviteToken, setInviteToken] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Confirm dialogs
  const [confirmDelete, setConfirmDelete] = useState<WorkspaceDTO | null>(null);
  const [confirmLeave, setConfirmLeave] = useState<WorkspaceDTO | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDashLoading(true);
    setDashError(null);
    try {
      const { data } = await apiFetch<DashboardDTO>('/api/work/dashboard');
      setDashboard(data);
    } catch (err) {
      setDashError(errorMessage(err));
    } finally {
      setDashLoading(false);
    }
  }, [user]);

  const loadWorkspaces = useCallback(async () => {
    if (!user) return;
    setWsLoading(true);
    try {
      const params = new URLSearchParams({
        scope,
        category: categoryFilter,
        sort: sortBy,
        page: String(page),
        limit: '9',
      });
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const { data, meta } = await apiFetch<{ items: WorkspaceDTO[] }>(`/api/workspaces?${params.toString()}`);
      setWsList({
        items: data.items,
        page: Number(meta?.page ?? 1),
        limit: Number(meta?.limit ?? 9),
        total: Number(meta?.total ?? data.items.length),
        totalPages: Number(meta?.totalPages ?? 1),
      });
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setWsLoading(false);
    }
  }, [user, scope, categoryFilter, sortBy, page, searchQuery]);

  useEffect(() => {
    if (user) {
      void loadDashboard();
    } else if (!authLoading) {
      setDashLoading(false);
    }
  }, [user, authLoading, loadDashboard]);

  useEffect(() => {
    if (user && activeTab === 'workspaces') {
      void loadWorkspaces();
    }
  }, [user, activeTab, loadWorkspaces]);

  const refreshAll = async () => {
    await Promise.all([loadDashboard(), activeTab === 'workspaces' ? loadWorkspaces() : Promise.resolve()]);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.name.trim().length < 2) {
      setNotice({ type: 'error', message: 'Workspace name must be at least 2 characters.' });
      return;
    }
    setCreating(true);
    try {
      const { data } = await apiPost<{ workspace: WorkspaceDTO }>('/api/workspaces', {
        name: createForm.name.trim(),
        description: createForm.description.trim(),
        category: createForm.category,
        purpose: createForm.purpose,
        visibility: createForm.visibility,
        logoUrl: createForm.logoUrl.trim() || undefined,
      });
      setShowCreate(false);
      setCreateForm({
        name: '',
        description: '',
        category: 'project',
        purpose: 'internal-team',
        visibility: 'private',
        logoUrl: '',
      });
      setNotice({ type: 'success', message: `Workspace "${data.workspace.name}" created (${data.workspace.identifier}).` });
      await refreshAll();
      router.push(ROUTES.workspace(data.workspace.id));
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setCreating(false);
    }
  };

  const handleArchiveToggle = async (ws: WorkspaceDTO) => {
    setBusyId(ws.id);
    try {
      const action = ws.status === 'archived' ? 'restore' : 'archive';
      await apiPost(`/api/workspaces/${ws.id}/archive`, { action });
      setNotice({
        type: 'success',
        message: action === 'archive' ? `Archived "${ws.name}".` : `Restored "${ws.name}".`,
      });
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!confirmDelete) return;
    setActionBusy(true);
    try {
      await apiDelete(`/api/workspaces/${confirmDelete.id}`);
      setNotice({ type: 'success', message: `Deleted "${confirmDelete.name}".` });
      setConfirmDelete(null);
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setActionBusy(false);
    }
  };

  const handleLeaveWorkspace = async () => {
    if (!confirmLeave) return;
    setActionBusy(true);
    try {
      await apiPost(`/api/workspaces/${confirmLeave.id}/leave`);
      setNotice({ type: 'success', message: `Left "${confirmLeave.name}".` });
      setConfirmLeave(null);
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinTarget) return;
    setJoining(true);
    try {
      await apiPost(`/api/workspaces/${joinTarget.id}/join-requests`, {
        message: joinMessage.trim() || undefined,
      });
      setNotice({ type: 'success', message: `Join request sent to "${joinTarget.name}".` });
      setJoinTarget(null);
      setJoinMessage('');
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setJoining(false);
    }
  };

  const handleInvitationAction = async (id: string, action: 'accept' | 'reject') => {
    setBusyId(id);
    try {
      await apiPost(`/api/invitations/${id}/${action}`);
      setNotice({
        type: 'success',
        message: action === 'accept' ? 'Invitation accepted! Workspace added.' : 'Invitation declined.',
      });
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptByToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken.trim()) return;
    setBusyId('token');
    try {
      const { data } = await apiPost<{ workspaceId: string }>('/api/invitations/accept-by-token', {
        token: inviteToken.trim(),
      });
      setInviteToken('');
      setNotice({ type: 'success', message: 'Invitation token verified and accepted.' });
      await refreshAll();
      router.push(ROUTES.workspace(data.workspaceId));
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleJoinRequestReview = async (requestId: string, action: 'approve' | 'reject') => {
    setBusyId(requestId);
    try {
      await apiPost(`/api/join-requests/${requestId}/${action}`);
      setNotice({
        type: 'success',
        message: action === 'approve' ? 'Join request approved.' : 'Join request rejected.',
      });
      await refreshAll();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkNotificationRead = async (id: string, href?: string) => {
    try {
      await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }),
      });
      if (href) {
        router.push(href);
      } else {
        await loadDashboard();
      }
    } catch {
      if (href) router.push(href);
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <div className={styles.inner}>
          <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading Work Dashboard…</div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AuthGuard
        title="Sign in to access Growly Workspaces"
        description="Create workspaces, manage projects and working stages, assign tasks, and collaborate with your team after signing in."
      >
        <></>
      </AuthGuard>
    );
  }

  const stats = dashboard?.stats;

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderInner}>
            <div>
              <div className={styles.companyBadge}>
                <Building2 size={15} /> Growly Workspaces
                <span className="badge badge-teal">MongoDB Live</span>
              </div>
              <h1 className={styles.wsName}>Work Dashboard</h1>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                Signed in as <strong>{user.name}</strong> ({user.email})
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void refreshAll()} disabled={dashLoading}>
                <RefreshCw size={14} className={dashLoading ? 'animate-spin' : ''} /> Refresh
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                <Plus size={14} /> Create Workspace
              </button>
            </div>
          </div>

          <div className="tabs" style={{ marginTop: 16, maxWidth: 'var(--content-max)', marginLeft: 'auto', marginRight: 'auto', padding: '0 var(--space-6)' }}>
            {([
              { id: 'overview', label: 'Overview' },
              { id: 'workspaces', label: `Workspaces (${stats?.totalWorkspaces ?? 0})` },
              { id: 'invitations', label: `Invitations (${stats?.pendingInvitations ?? 0})` },
              { id: 'requests', label: `Join Requests (${stats?.pendingJoinRequests ?? 0})` },
            ] as Array<{ id: WorkTab; label: string }>).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-item ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          {dashError && (
            <div className="card" style={{ padding: 20, marginBottom: 16, borderColor: 'var(--color-red)', color: 'var(--color-red)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                <AlertCircle size={16} /> Unable to load dashboard data
              </div>
              <p style={{ fontSize: 13, marginTop: 6 }}>{dashError}</p>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className={styles.overview}>
              {/* 1. Compact KPI Strip */}
              <div className={styles.statsRow}>
                {[
                  { icon: <Building2 size={16} style={{ color: 'var(--color-primary-text)' }} />, label: 'Active Workspaces', value: stats?.totalWorkspaces ?? 0, sub: `${stats?.ownedWorkspaces ?? 0} owned · ${stats?.joinedWorkspaces ?? 0} joined` },
                  { icon: <FolderKanban size={16} style={{ color: 'var(--color-teal-text)' }} />, label: 'Current Projects', value: stats?.activeProjects ?? 0, sub: `${dashboard?.currentProjects?.length ?? 0} total tracked` },
                  { icon: <CheckSquare size={16} style={{ color: 'var(--color-saffron-text)' }} />, label: 'Tasks (Pending / Done)', value: `${stats?.pendingTasks ?? 0} / ${stats?.completedTasks ?? 0}`, sub: `${stats?.overdueTasks ?? 0} overdue assigned` },
                  { icon: <Users size={16} style={{ color: 'var(--color-primary-text)' }} />, label: 'Team & Inbox', value: stats?.teamMembers ?? 0, sub: `${stats?.pendingInvitations ?? 0} invites · ${stats?.pendingJoinRequests ?? 0} requests` },
                ].map((s) => (
                  <div key={s.label} className={`${styles.statCard} card`}>
                    {s.icon}
                    <div className={styles.statLabel}>{s.label}</div>
                    <div className={styles.statValue}>{dashLoading ? '—' : s.value}</div>
                    <div className={styles.statSub}>{s.sub}</div>
                  </div>
                ))}
              </div>

              {/* 2. Current Projects & Working Stages */}
              <div className="card" style={{ padding: 'var(--space-4)' }}>
                <div className={styles.sectionHeader}>
                  <h3>Current Projects &amp; Progress</h3>
                  <span className="badge badge-neutral">{dashboard?.currentProjects?.length ?? 0} projects</span>
                </div>
                {dashLoading ? (
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Loading projects…</p>
                ) : !(dashboard?.currentProjects?.length) ? (
                  <div className={styles.emptyBox}>
                    <p>No active projects yet across your workspaces. Open a workspace to create a project and stages.</p>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('workspaces')}>
                      Open Workspaces
                    </button>
                  </div>
                ) : (
                  <div className={styles.projectsGrid}>
                    {dashboard.currentProjects.slice(0, 6).map((proj) => (
                      <Link key={proj.id} href={`${ROUTES.workspace(proj.workspaceId)}?tab=projects`} className={`${styles.projectCard} card card-hoverable`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="badge badge-primary">{proj.workspaceName}</span>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <span className="chip" style={{ fontSize: 10, borderColor: priorityColor[proj.priority], color: priorityColor[proj.priority] }}>
                              {proj.priority}
                            </span>
                            <span className="badge badge-teal">{proj.progress}%</span>
                          </div>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--color-text)' }}>{proj.title}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--color-text-secondary)', flexWrap: 'wrap', gap: 6 }}>
                          <span>Stage: <strong>{proj.currentStage || proj.status.replace('_', ' ')}</strong></span>
                          <span>{proj.completedTaskCount}/{proj.taskCount} tasks done</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill progress-primary" style={{ width: `${proj.progress}%` }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--color-text-muted)', flexWrap: 'wrap', gap: 6 }}>
                          <span><Users size={11} style={{ verticalAlign: 'middle' }} /> {proj.memberCount} members</span>
                          <span>{proj.deadline ? `Due ${formatDate(proj.deadline)}` : 'No deadline'}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Active Workspaces */}
              <div className="card" style={{ padding: 'var(--space-4)' }}>
                <div className={styles.sectionHeader}>
                  <h3>Active Workspaces</h3>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTab('workspaces')}>
                    Browse &amp; Manage →
                  </button>
                </div>
                {dashLoading ? (
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Loading workspaces…</p>
                ) : !dashboard?.workspaces.length ? (
                  <div className={styles.emptyBox}>
                    <p>You are not part of any workspace yet.</p>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                      <Plus size={14} /> Create your first workspace
                    </button>
                  </div>
                ) : (
                  <div className={styles.wsMiniGrid}>
                    {dashboard.workspaces.slice(0, 6).map((ws) => (
                      <Link key={ws.id} href={ROUTES.workspace(ws.id)} className={`${styles.wsMiniCard} card card-hoverable`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <span className="badge badge-neutral">{ws.identifier}</span>
                          <span className="badge badge-teal">
                            {ws.role === 'owner' ? 'Owner' : ws.role?.replace('_', ' ')}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                          {ws.logoUrl ? (
                            <img src={ws.logoUrl} alt={ws.name} style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover' }} />
                          ) : (
                            <Building2 size={18} style={{ color: 'var(--color-primary-text)', flexShrink: 0 }} />
                          )}
                          <div style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ws.name}</div>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4, lineHeight: 1.4 }}>
                          {ws.description ? `${ws.description.slice(0, 80)}${ws.description.length > 80 ? '…' : ''}` : 'Active collaboration workspace'}
                        </div>
                        <div style={{ display: 'flex', gap: 10, fontSize: 11, color: 'var(--color-text-muted)', marginTop: 10, flexWrap: 'wrap' }}>
                          <span><Users size={11} /> {ws.memberCount}</span>
                          <span><FolderKanban size={11} /> {ws.projectCount}</span>
                          <span>{ws.visibility === 'public' ? <Globe size={11} /> : <Lock size={11} />} {ws.visibility}</span>
                          <span>{relativeTime(ws.updatedAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Compact Split Action Panels: Tasks & Deadlines | Team, Activity & Notifications */}
              <div className={styles.overviewGrid}>
                <div className={`${styles.recentTasks} card`}>
                  <div className={styles.sectionHeader}>
                    <h3>Tasks &amp; Deadlines</h3>
                  </div>
                  <div className={styles.miniTabs}>
                    {([
                      ['assigned', `Assigned (${dashboard?.assignedTasks.length ?? 0})`],
                      ['pending', `Pending (${dashboard?.pendingTasks?.length ?? 0})`],
                      ['completed', `Completed (${dashboard?.completedTasks?.length ?? 0})`],
                      ['deadlines', `Deadlines (${dashboard?.upcomingDeadlines.length ?? 0})`],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className={`chip chip-selectable ${taskSubTab === key ? 'selected' : ''}`}
                        onClick={() => setTaskSubTab(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {(() => {
                    const list =
                      taskSubTab === 'assigned'
                        ? (dashboard?.assignedTasks ?? [])
                        : taskSubTab === 'pending'
                          ? (dashboard?.pendingTasks ?? [])
                          : taskSubTab === 'completed'
                            ? (dashboard?.completedTasks ?? [])
                            : (dashboard?.upcomingDeadlines ?? []);
                    if (list.length === 0) {
                      return <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No tasks in this category right now.</p>;
                    }
                    return list.slice(0, 7).map((task) => {
                      const overdue = task.status !== 'completed' && task.deadline && new Date(task.deadline).getTime() < Date.now();
                      return (
                        <Link key={task.id} href={`${ROUTES.workspace(task.workspaceId)}?tab=tasks`} className={styles.taskRow}>
                          <div className={styles.taskStatusDot} style={{ background: taskStatusColor[task.status] ?? 'var(--color-primary)' }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)' }}>{task.title}</div>
                            <div style={{ fontSize: 11, color: overdue ? 'var(--color-red-text)' : 'var(--color-text-muted)', marginTop: 2 }}>
                              {taskStatusLabel[task.status] ?? task.status}
                              {task.assignee ? ` · ${task.assignee.name}` : ''}
                              {task.deadline ? ` · Due ${formatDate(task.deadline)}` : ''}
                              {overdue ? ' (Overdue)' : ''}
                            </div>
                          </div>
                          <span className="chip" style={{ fontSize: 10, borderColor: priorityColor[task.priority], color: priorityColor[task.priority] }}>
                            {task.priority}
                          </span>
                        </Link>
                      );
                    });
                  })()}
                </div>

                <div className={`${styles.teamCard} card`}>
                  <div className={styles.sectionHeader}>
                    <h3>Team, Activity &amp; Alerts</h3>
                    <Link href={ROUTES.notifications} className="btn btn-ghost btn-sm">
                      All ({stats?.unreadNotifications ?? 0} unread)
                    </Link>
                  </div>
                  <div className={styles.miniTabs}>
                    {([
                      ['team', `Team (${dashboard?.teamMembers?.length ?? 0})`],
                      ['activity', `Activity (${dashboard?.recentActivity.length ?? 0})`],
                      ['notifications', `Notifications (${dashboard?.recentNotifications.length ?? 0})`],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className={`chip chip-selectable ${teamSubTab === key ? 'selected' : ''}`}
                        onClick={() => setTeamSubTab(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {teamSubTab === 'team' && (
                    !(dashboard?.teamMembers?.length) ? (
                      <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No workspace teammates yet. Invite members inside a workspace.</p>
                    ) : (
                      dashboard.teamMembers.slice(0, 7).map((member) => (
                        <Link key={`${member.workspaceId}-${member.id}`} href={ROUTES.profile(member.id)} className={styles.teamRow} style={{ textDecoration: 'none', color: 'inherit' }}>
                          <div className="avatar avatar-xs" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: 10, flexShrink: 0 }}>
                            {member.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text)' }}>{member.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {member.workspaceName} {member.headline ? `· ${member.headline}` : ''}
                            </div>
                          </div>
                          <span className="badge badge-neutral">{member.role.replace('_', ' ')}</span>
                        </Link>
                      ))
                    )
                  )}

                  {teamSubTab === 'activity' && (
                    !dashboard?.recentActivity.length ? (
                      <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No workspace activity recorded yet.</p>
                    ) : (
                      dashboard.recentActivity.slice(0, 7).map((act) => (
                        <div key={act.id} className={styles.taskRow}>
                          <div className="avatar avatar-xs" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: 10, flexShrink: 0 }}>
                            {act.actor.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, fontSize: 12 }}>
                            <strong>{act.actor.name}</strong> {act.action}
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{relativeTime(act.createdAt)}</div>
                          </div>
                        </div>
                      ))
                    )
                  )}

                  {teamSubTab === 'notifications' && (
                    !dashboard?.recentNotifications.length ? (
                      <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>You have no workspace notifications yet.</p>
                    ) : (
                      dashboard.recentNotifications.slice(0, 7).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={styles.notifBtn}
                          onClick={() => void handleMarkNotificationRead(n.id, n.href)}
                        >
                          <Bell size={14} style={{ color: n.read ? 'var(--color-text-muted)' : 'var(--color-saffron)', flexShrink: 0 }} />
                          <div style={{ flex: 1, textAlign: 'left' }}>
                            <div style={{ fontSize: 13, fontWeight: n.read ? 500 : 700 }}>{n.title}</div>
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{n.body} · {relativeTime(n.createdAt)}</div>
                          </div>
                        </button>
                      ))
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* WORKSPACES TAB */}
          {activeTab === 'workspaces' && (
            <div>
              <div className={styles.toolbar}>
                <div className={styles.scopePills}>
                  {([
                    { id: 'all', label: 'All Accessible' },
                    { id: 'my', label: 'My Workspaces' },
                    { id: 'joined', label: 'Joined' },
                    { id: 'public', label: 'Discover Public' },
                    { id: 'archived', label: 'Archived' },
                  ] as Array<{ id: ScopeFilter; label: string }>).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`${styles.scopeBtn} ${scope === item.id ? styles.scopeBtnActive : ''}`}
                      onClick={() => { setScope(item.id); setPage(1); }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className={styles.filterControls}>
                  <div className={styles.searchBox}>
                    <Search size={14} style={{ color: 'var(--color-text-muted)' }} />
                    <input
                      type="search"
                      placeholder="Search name, identifier, description…"
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                      className={styles.searchInput}
                    />
                  </div>
                  <select
                    className="form-input"
                    value={categoryFilter}
                    onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
                    style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}
                  >
                    <option value="all">All categories</option>
                    {WORKSPACE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{categoryLabel[c]}</option>
                    ))}
                  </select>
                  <select
                    className="form-input"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}
                  >
                    <option value="updatedAt">Recently updated</option>
                    <option value="createdAt">Created date</option>
                    <option value="name">Name (A–Z)</option>
                  </select>
                </div>
              </div>

              {wsLoading ? (
                <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading workspaces…</div>
              ) : wsList.items.length === 0 ? (
                <div className="card" style={{ padding: 48, textAlign: 'center' }}>
                  <FolderKanban size={36} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                  <h3 style={{ fontWeight: 700, marginBottom: 6 }}>No workspaces found</h3>
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16 }}>
                    Adjust your filters or create a new workspace.
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                    <Plus size={14} /> Create Workspace
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.wsGrid}>
                    {wsList.items.map((ws) => (
                      <div key={ws.id} className={`${styles.wsCard} card card-hoverable`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <span className="badge badge-neutral">{ws.identifier}</span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <span className={`badge ${ws.visibility === 'public' ? 'badge-teal' : 'badge-neutral'}`}>
                              {ws.visibility === 'public' ? <Globe size={11} /> : <Lock size={11} />} {ws.visibility}
                            </span>
                            {ws.status === 'archived' && <span className="badge badge-saffron">Archived</span>}
                          </div>
                        </div>

                        <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 10 }}>{ws.name}</h3>
                        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 6, lineHeight: 1.5, flex: 1 }}>
                          {ws.description}
                        </p>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                          <span className="chip">{categoryLabel[ws.category] ?? ws.category}</span>
                          <span className="chip">{purposeLabel[ws.purpose] ?? ws.purpose}</span>
                          {ws.role && <span className="chip" style={{ color: 'var(--color-primary)' }}>{ws.role.replace('_', ' ')}</span>}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--color-text-muted)', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                          <span><Users size={12} /> {ws.memberCount} · <FolderKanban size={12} /> {ws.projectCount}</span>
                          <span>Updated {relativeTime(ws.updatedAt)}</span>
                        </div>

                        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                          {ws.role ? (
                            <Link href={ROUTES.workspace(ws.id)} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                              Open Workspace
                            </Link>
                          ) : (
                            <>
                              <Link href={ROUTES.workspace(ws.id)} className="btn btn-outline btn-sm">
                                View
                              </Link>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ flex: 1 }}
                                onClick={() => setJoinTarget(ws)}
                              >
                                <UserCheck size={13} /> Request to Join
                              </button>
                            </>
                          )}

                          {ws.permissions?.canManageWorkspace && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              title={ws.status === 'archived' ? 'Restore workspace' : 'Archive workspace'}
                              disabled={busyId === ws.id}
                              onClick={() => void handleArchiveToggle(ws)}
                            >
                              {ws.status === 'archived' ? <RotateCcw size={13} /> : <Archive size={13} />}
                            </button>
                          )}

                          {ws.role && ws.role !== 'owner' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              title="Leave workspace"
                              onClick={() => setConfirmLeave(ws)}
                            >
                              <LogOut size={13} />
                            </button>
                          )}

                          {ws.permissions?.canDeleteWorkspace && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              title="Delete workspace"
                              onClick={() => setConfirmDelete(ws)}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {wsList.totalPages > 1 && (
                    <div className={styles.pagination}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>
                      <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                        Page {wsList.page} of {wsList.totalPages} ({wsList.total} total)
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={page >= wsList.totalPages}
                        onClick={() => setPage((p) => Math.min(wsList.totalPages, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* INVITATIONS TAB */}
          {activeTab === 'invitations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <form onSubmit={handleAcceptByToken} className="card" style={{ padding: 'var(--space-4)', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <Shield size={16} style={{ color: 'var(--color-primary)' }} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Have an invitation token? Paste it here to accept…"
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  style={{ flex: 1, minWidth: 220 }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={busyId === 'token'}>
                  {busyId === 'token' ? 'Verifying…' : 'Accept by Token'}
                </button>
              </form>

              {!dashboard?.invitations.length ? (
                <div className="card" style={{ padding: 48, textAlign: 'center' }}>
                  <Inbox size={36} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                  <h3 style={{ fontWeight: 700 }}>No pending invitations</h3>
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    Workspace invitations sent to {user.email} will appear here.
                  </p>
                </div>
              ) : (
                dashboard.invitations.map((inv) => (
                  <div key={inv.id} className="card" style={{ padding: 'var(--space-5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontWeight: 800, fontSize: 16 }}>{inv.workspaceName ?? 'Workspace'}</span>
                        <span className="badge badge-saffron">{inv.role.replace('_', ' ')}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                        Invited by <strong>{inv.invitedBy.name}</strong> · Expires {formatDate(inv.expiresAt)}
                      </div>
                      {inv.message && (
                        <p style={{ fontSize: 13, marginTop: 8, padding: '8px 12px', background: 'var(--color-bg-secondary)', borderRadius: 8 }}>
                          &ldquo;{inv.message}&rdquo;
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-teal btn-sm"
                        disabled={busyId === inv.id}
                        onClick={() => void handleInvitationAction(inv.id, 'accept')}
                      >
                        <Check size={14} /> Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busyId === inv.id}
                        onClick={() => void handleInvitationAction(inv.id, 'reject')}
                      >
                        <X size={14} /> Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* JOIN REQUESTS TAB */}
          {activeTab === 'requests' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {!dashboard?.joinRequests.length ? (
                <div className="card" style={{ padding: 48, textAlign: 'center' }}>
                  <UserCheck size={36} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
                  <h3 style={{ fontWeight: 700 }}>No pending join requests</h3>
                  <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    Requests to join public workspaces you own or administer appear here.
                  </p>
                </div>
              ) : (
                dashboard.joinRequests.map((reqItem) => (
                  <div key={reqItem.id} className="card" style={{ padding: 'var(--space-5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                        <strong>{reqItem.user.name}</strong>
                        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>({reqItem.user.email})</span>
                        <span className="badge badge-neutral">wants to join {reqItem.workspaceName}</span>
                      </div>
                      {reqItem.message && (
                        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 6 }}>
                          &ldquo;{reqItem.message}&rdquo;
                        </p>
                      )}
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                        Requested {relativeTime(reqItem.createdAt)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-teal btn-sm"
                        disabled={busyId === reqItem.id}
                        onClick={() => void handleJoinRequestReview(reqItem.id, 'approve')}
                      >
                        <Check size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === reqItem.id}
                        onClick={() => void handleJoinRequestReview(reqItem.id, 'reject')}
                      >
                        <X size={14} /> Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Workspace Modal */}
      <Modal
        open={showCreate}
        title="Create New Workspace"
        description="Set up a persistent collaborative workspace in MongoDB."
        onClose={() => setShowCreate(false)}
      >
        <form onSubmit={handleCreateWorkspace} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Workspace Name *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              className="form-input"
              placeholder="e.g. Growly Growth Engineering"
              value={createForm.name}
              onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              maxLength={2000}
              className="form-input"
              placeholder="What is this workspace for?"
              value={createForm.description}
              onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="responsive-grid-2">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={createForm.category}
                onChange={(e) => setCreateForm((f) => ({ ...f, category: e.target.value as WorkspaceCategory }))}
              >
                {WORKSPACE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{categoryLabel[c]}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Purpose *</label>
              <select
                className="form-input"
                value={createForm.purpose}
                onChange={(e) => setCreateForm((f) => ({ ...f, purpose: e.target.value as WorkspacePurpose }))}
              >
                {WORKSPACE_PURPOSES.map((p) => (
                  <option key={p} value={p}>{purposeLabel[p]}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="responsive-grid-2">
            <div className="form-group">
              <label className="form-label">Visibility *</label>
              <select
                className="form-input"
                value={createForm.visibility}
                onChange={(e) => setCreateForm((f) => ({ ...f, visibility: e.target.value as WorkspaceVisibility }))}
              >
                <option value="private">Private (invite only)</option>
                <option value="public">Public (discover & request to join)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Owner</label>
              <input type="text" className="form-input" value={`${user.name} (You)`} disabled />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Logo URL (optional)</label>
            <input
              type="url"
              className="form-input"
              placeholder="https://example.com/logo.png"
              value={createForm.logoUrl}
              onChange={(e) => setCreateForm((f) => ({ ...f, logoUrl: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
              {creating ? 'Creating…' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Request to Join Modal */}
      <Modal
        open={Boolean(joinTarget)}
        title={`Request to join ${joinTarget?.name ?? ''}`}
        onClose={() => setJoinTarget(null)}
      >
        <form onSubmit={handleRequestJoin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Send a join request to the workspace administrators.
          </p>
          <textarea
            rows={3}
            className="form-input"
            placeholder="Optional note introducing yourself…"
            value={joinMessage}
            onChange={(e) => setJoinMessage(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setJoinTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={joining}>
              {joining ? 'Sending…' : 'Send Join Request'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Workspace"
        message={`Permanently delete "${confirmDelete?.name}" along with all its projects, tasks, files, and discussions? This cannot be undone.`}
        confirmLabel="Delete Workspace"
        danger
        busy={actionBusy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void handleDeleteWorkspace()}
      />

      <ConfirmDialog
        open={Boolean(confirmLeave)}
        title="Leave Workspace"
        message={`Leave "${confirmLeave?.name}"? You will lose access unless re-invited.`}
        confirmLabel="Leave Workspace"
        danger
        busy={actionBusy}
        onCancel={() => setConfirmLeave(null)}
        onConfirm={() => void handleLeaveWorkspace()}
      />
    </AppShell>
  );
}
