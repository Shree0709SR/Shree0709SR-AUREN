'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Archive, ArrowLeft, Building2, Calendar, Check, CheckSquare, Crown,
  Download, FolderKanban, Globe, Lock, LogOut, Mail, Plus, RefreshCw,
  RotateCcw, Search, Send, Trash2, Upload, UserCheck, UserMinus, Users, X,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import WorkspaceCommsTab from '@/components/work/WorkspaceCommsTab';
import WorkspaceProjectsTab from '@/components/work/WorkspaceProjectsTab';
import WorkspaceTasksTab from '@/components/work/WorkspaceTasksTab';
import { useAuth } from '@/contexts/AuthContext';
import { apiDelete, apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatBytes, formatDate, relativeTime } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import {
  WORKSPACE_CATEGORIES, WORKSPACE_PURPOSES, WORKSPACE_ROLES,
  type ActivityDTO, type FileAttachmentDTO, type InvitationDTO,
  type JoinRequestDTO, type MeetingDTO, type MembershipDTO, type ProjectDTO,
  type UserSummaryDTO, type WorkspaceCategory, type WorkspaceDTO,
  type WorkspacePurpose, type WorkspaceRole, type WorkspaceVisibility,
} from '@/types/work';
import styles from './page.module.css';

type Tab =
  | 'overview'
  | 'projects'
  | 'tasks'
  | 'comms'
  | 'meetings'
  | 'files'
  | 'members'
  | 'invitations'
  | 'activity'
  | 'settings';

const ASSIGNABLE_ROLES: Array<{ value: Exclude<WorkspaceRole, 'owner'>; label: string }> = [
  { value: 'admin', label: 'Workspace Admin' },
  { value: 'project_manager', label: 'Project Manager' },
  { value: 'member', label: 'Team Member' },
  { value: 'viewer', label: 'Viewer' },
];

function WorkspaceDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const workspaceId = params.id;

  const initialTab = (searchParams.get('tab') as Tab | null) ?? 'overview';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const showNotice = useCallback((type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceDTO | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [hasPendingJoin, setHasPendingJoin] = useState(false);

  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [members, setMembers] = useState<MembershipDTO[]>([]);
  const [invitations, setInvitations] = useState<InvitationDTO[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequestDTO[]>([]);
  const [meetings, setMeetings] = useState<MeetingDTO[]>([]);
  const [files, setFiles] = useState<FileAttachmentDTO[]>([]);
  const [activities, setActivities] = useState<ActivityDTO[]>([]);

  // Members filters
  const [memberSearch, setMemberSearch] = useState('');
  const [memberRoleFilter, setMemberRoleFilter] = useState('all');

  // Invite modal / form
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState<UserSummaryDTO[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserSummaryDTO | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<WorkspaceRole, 'owner'>>('member');
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviting, setInviting] = useState(false);
  const [latestToken, setLatestToken] = useState<string | null>(null);

  // Meeting modal
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: '', startsAt: '', durationMinutes: 30, meetingUrl: '', notes: '',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState<{
    name: string;
    description: string;
    category: WorkspaceCategory;
    purpose: WorkspacePurpose;
    visibility: WorkspaceVisibility;
    logoUrl: string;
  }>({
    name: '', description: '', category: 'project', purpose: 'internal-team', visibility: 'private', logoUrl: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Confirmations
  const [confirmDeleteWs, setConfirmDeleteWs] = useState(false);
  const [confirmLeaveWs, setConfirmLeaveWs] = useState(false);
  const [removeMemberTarget, setRemoveMemberTarget] = useState<MembershipDTO | null>(null);
  const [transferTarget, setTransferTarget] = useState<MembershipDTO | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const loadWorkspaceCore = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await apiFetch<{
        workspace: WorkspaceDTO;
        isMember: boolean;
        hasPendingJoinRequest: boolean;
      }>(`/api/workspaces/${workspaceId}`);

      setWorkspace(data.workspace);
      setIsMember(data.isMember);
      setHasPendingJoin(data.hasPendingJoinRequest);
      setSettingsForm({
        name: data.workspace.name,
        description: data.workspace.description,
        category: data.workspace.category,
        purpose: data.workspace.purpose,
        visibility: data.workspace.visibility,
        logoUrl: data.workspace.logoUrl ?? '',
      });

      if (data.isMember) {
        const perms = data.workspace.permissions;
        const [projRes, memRes, meetRes, fileRes, actRes, invRes, reqRes] = await Promise.all([
          apiFetch<{ items: ProjectDTO[] }>(`/api/workspaces/${workspaceId}/projects`),
          apiFetch<{ items: MembershipDTO[] }>(`/api/workspaces/${workspaceId}/members`),
          apiFetch<{ items: MeetingDTO[] }>(`/api/workspaces/${workspaceId}/meetings`),
          apiFetch<{ items: FileAttachmentDTO[] }>(`/api/workspaces/${workspaceId}/attachments`),
          apiFetch<{ items: ActivityDTO[] }>(`/api/workspaces/${workspaceId}/activity?limit=25`),
          perms?.canInvite
            ? apiFetch<{ items: InvitationDTO[] }>(`/api/workspaces/${workspaceId}/invitations`)
            : Promise.resolve({ data: { items: [] as InvitationDTO[] } }),
          perms?.canManageRequests
            ? apiFetch<{ items: JoinRequestDTO[] }>(`/api/workspaces/${workspaceId}/join-requests`)
            : Promise.resolve({ data: { items: [] as JoinRequestDTO[] } }),
        ]);

        setProjects(projRes.data.items);
        setMembers(memRes.data.items);
        setMeetings(meetRes.data.items);
        setFiles(fileRes.data.items);
        setActivities(actRes.data.items);
        setInvitations(invRes.data.items);
        setJoinRequests(reqRes.data.items);
      }
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, workspaceId]);

  useEffect(() => {
    if (user) {
      void loadWorkspaceCore();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadWorkspaceCore]);

  useEffect(() => {
    const requested = searchParams.get('tab') as Tab | null;
    if (requested) setTab(requested);
  }, [searchParams]);

  // Search Growly users for invitations
  useEffect(() => {
    if (!showInviteModal) return;
    let active = true;
    const handle = window.setTimeout(async () => {
      try {
        const { data } = await apiFetch<{ items: UserSummaryDTO[] }>(
          `/api/users/search?workspaceId=${workspaceId}&q=${encodeURIComponent(userQuery)}`,
        );
        if (active) setUserResults(data.items);
      } catch {
        if (active) setUserResults([]);
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [showInviteModal, userQuery, workspaceId]);

  const handleRequestJoin = async () => {
    try {
      await apiPost(`/api/workspaces/${workspaceId}/join-requests`, {});
      setHasPendingJoin(true);
      showNotice('success', 'Join request sent to workspace admins.');
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      const payload = selectedUser
        ? { userId: selectedUser.id, role: inviteRole, message: inviteMessage.trim() || undefined }
        : { email: inviteEmail.trim(), role: inviteRole, message: inviteMessage.trim() || undefined };
      const { data } = await apiPost<{ invitation: InvitationDTO; inviteToken: string }>(
        `/api/workspaces/${workspaceId}/invitations`,
        payload,
      );
      setLatestToken(data.inviteToken);
      setShowInviteModal(false);
      setSelectedUser(null);
      setInviteEmail('');
      setInviteMessage('');
      showNotice('success', `Invitation sent to ${data.invitation.email}.`);
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    } finally {
      setInviting(false);
    }
  };

  const handleRevokeInvite = async (invitationId: string) => {
    try {
      await apiDelete(`/api/invitations/${invitationId}`);
      showNotice('success', 'Invitation revoked.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleResendInvite = async (invitationId: string) => {
    try {
      const { data } = await apiPost<{ inviteToken: string }>(`/api/invitations/${invitationId}/resend`);
      setLatestToken(data.inviteToken);
      showNotice('success', 'Invitation resent with a refreshed token.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleReviewJoinRequest = async (requestId: string, action: 'approve' | 'reject') => {
    try {
      await apiPost(`/api/join-requests/${requestId}/${action}`);
      showNotice('success', action === 'approve' ? 'Member approved and added.' : 'Join request rejected.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleChangeMemberRole = async (memberId: string, role: string) => {
    try {
      await apiPatch(`/api/workspaces/${workspaceId}/members/${memberId}`, { role });
      showNotice('success', 'Member role updated.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleRemoveMember = async () => {
    if (!removeMemberTarget) return;
    setConfirmBusy(true);
    try {
      await apiDelete(`/api/workspaces/${workspaceId}/members/${removeMemberTarget.id}`);
      showNotice('success', `Removed ${removeMemberTarget.user.name} from workspace.`);
      setRemoveMemberTarget(null);
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTarget) return;
    setConfirmBusy(true);
    try {
      await apiPost(`/api/workspaces/${workspaceId}/transfer-ownership`, {
        targetMemberId: transferTarget.id,
      });
      showNotice('success', `Transferred ownership to ${transferTarget.user.name}.`);
      setTransferTarget(null);
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost(`/api/workspaces/${workspaceId}/meetings`, {
        title: meetingForm.title.trim(),
        startsAt: new Date(meetingForm.startsAt).toISOString(),
        durationMinutes: Number(meetingForm.durationMinutes) || 30,
        meetingUrl: meetingForm.meetingUrl.trim() || undefined,
        notes: meetingForm.notes.trim() || undefined,
      });
      setShowMeetingModal(false);
      setMeetingForm({ title: '', startsAt: '', durationMinutes: 30, meetingUrl: '', notes: '' });
      showNotice('success', 'Meeting scheduled.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleMeetingStatus = async (meetingId: string, status: 'completed' | 'cancelled') => {
    try {
      await apiPatch(`/api/meetings/${meetingId}`, { status });
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleUploadWorkspaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/workspaces/${workspaceId}/attachments`, {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message ?? 'Upload failed.');
      }
      showNotice('success', `Uploaded "${file.name}".`);
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await apiDelete(`/api/attachments/${fileId}`);
      showNotice('success', 'File deleted.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiPatch(`/api/workspaces/${workspaceId}`, {
        name: settingsForm.name.trim(),
        description: settingsForm.description.trim(),
        category: settingsForm.category,
        purpose: settingsForm.purpose,
        visibility: settingsForm.visibility,
        logoUrl: settingsForm.logoUrl.trim() || undefined,
      });
      showNotice('success', 'Workspace settings saved.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!workspace) return;
    try {
      const action = workspace.status === 'archived' ? 'restore' : 'archive';
      await apiPost(`/api/workspaces/${workspaceId}/archive`, { action });
      showNotice('success', action === 'archive' ? 'Workspace archived.' : 'Workspace restored.');
      await loadWorkspaceCore();
    } catch (err) {
      showNotice('error', errorMessage(err));
    }
  };

  const handleDeleteWorkspace = async () => {
    setConfirmBusy(true);
    try {
      await apiDelete(`/api/workspaces/${workspaceId}`);
      router.push(ROUTES.work);
    } catch (err) {
      showNotice('error', errorMessage(err));
      setConfirmBusy(false);
      setConfirmDeleteWs(false);
    }
  };

  const handleLeaveWorkspace = async () => {
    setConfirmBusy(true);
    try {
      await apiPost(`/api/workspaces/${workspaceId}/leave`);
      router.push(ROUTES.work);
    } catch (err) {
      showNotice('error', errorMessage(err));
      setConfirmBusy(false);
      setConfirmLeaveWs(false);
    }
  };

  if (authLoading || loading) {
    return (
      <AppShell>
        <div className={styles.inner}>
          <div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading workspace…</div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className={styles.inner}>
          <div className="card" style={{ padding: 48, textAlign: 'center' }}>
            <h2 style={{ fontWeight: 800, marginBottom: 8 }}>Sign in required</h2>
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 18 }}>
              Sign in to access this workspace.
            </p>
            <Link href={ROUTES.login} className="btn btn-primary btn-sm">Sign in</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  if (loadError || !workspace) {
    return (
      <AppShell>
        <div className={styles.inner}>
          <div className="card" style={{ padding: 48, textAlign: 'center' }}>
            <h2 style={{ fontWeight: 800, marginBottom: 8 }}>Workspace unavailable</h2>
            <p style={{ fontSize: 13, color: 'var(--color-red)', marginBottom: 18 }}>
              {loadError ?? 'Workspace not found or you do not have access.'}
            </p>
            <Link href={ROUTES.work} className="btn btn-outline btn-sm">← Back to Work Dashboard</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const perms = workspace.permissions;
  const filteredMembers = members.filter((m) => {
    const matchRole = memberRoleFilter === 'all' || m.role === memberRoleFilter;
    const q = memberSearch.trim().toLowerCase();
    const matchQ = !q || m.user.name.toLowerCase().includes(q) || (m.user.email ?? '').toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const canComment = isMember && workspace.role !== 'viewer';
  const canEditTasks = isMember && workspace.role !== 'viewer';
  const avgProgress = projects.length
    ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length)
    : 0;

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
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void loadWorkspaceCore()}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            <div className={styles.titleRow}>
              <div>
                <div className={styles.companyBadge}>
                  <Building2 size={15} /> {workspace.identifier}
                  <span className={`badge ${workspace.visibility === 'public' ? 'badge-teal' : 'badge-neutral'}`}>
                    {workspace.visibility === 'public' ? <Globe size={11} /> : <Lock size={11} />} {workspace.visibility}
                  </span>
                  {workspace.status === 'archived' && <span className="badge badge-saffron">Archived</span>}
                  {workspace.role && (
                    <span className="badge badge-primary">
                      {workspace.role === 'owner' ? 'Foreign' : workspace.role.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <h1 className={styles.wsName}>{workspace.name}</h1>
                <p className={styles.wsDesc}>{workspace.description}</p>
              </div>
              <div className={styles.headerActions}>
                {!isMember && workspace.visibility === 'public' && (
                  <button type="button" className="btn btn-primary btn-sm" disabled={hasPendingJoin} onClick={() => void handleRequestJoin()}>
                    <UserCheck size={14} /> {hasPendingJoin ? 'Join Request Pending' : 'Request to Join'}
                  </button>
                )}
                {perms?.canInvite && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowInviteModal(true)}>
                    <Plus size={14} /> Invite Member
                  </button>
                )}
                {isMember && workspace.role !== 'owner' && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmLeaveWs(true)}>
                    <LogOut size={14} /> Leave
                  </button>
                )}
              </div>
            </div>

            {isMember && (
              <div className="tabs" style={{ marginTop: 18 }}>
                {([
                  { id: 'overview', label: 'Overview' },
                  { id: 'projects', label: `Projects (${projects.length})` },
                  { id: 'tasks', label: 'Tasks' },
                  { id: 'comms', label: 'Discussions & Polls' },
                  { id: 'meetings', label: `Meetings (${meetings.length})` },
                  { id: 'files', label: `Files (${files.length})` },
                  { id: 'members', label: `Members (${members.length})` },
                  ...(perms?.canInvite ? [{ id: 'invitations', label: `Invites & Requests (${invitations.filter((i) => i.status === 'pending').length + joinRequests.filter((r) => r.status === 'pending').length})` }] : []),
                  { id: 'activity', label: 'Activity' },
                  ...(perms?.canManageWorkspace ? [{ id: 'settings', label: 'Settings' }] : []),
                ] as Array<{ id: Tab; label: string }>).map((t) => (
                  <button key={t.id} type="button" className={`tab-item ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={styles.inner}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />

          {latestToken && (
            <div className="card" style={{ padding: 14, marginBottom: 16, borderColor: 'var(--color-teal)', background: 'var(--color-teal-subtle)', fontSize: 13 }}>
              <strong>Invitation Token Generated:</strong> <code>{latestToken}</code>
              <span style={{ marginLeft: 8, color: 'var(--color-text-secondary)' }}>
                (Share with recipient or they can accept directly from Work Dashboard → Invitations)
              </span>
            </div>
          )}

          {!isMember ? (
            <div className="card" style={{ padding: 36, textAlign: 'center' }}>
              <h3 style={{ fontWeight: 800, marginBottom: 8 }}>Public Workspace Preview</h3>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)', maxWidth: 500, margin: '0 auto 20px' }}>
                This workspace has {workspace.memberCount} members and {workspace.projectCount} projects. Request to join to access internal projects, tasks, and files.
              </p>
              <button type="button" className="btn btn-primary btn-sm" disabled={hasPendingJoin} onClick={() => void handleRequestJoin()}>
                {hasPendingJoin ? 'Join Request Already Pending' : 'Send Join Request'}
              </button>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className={styles.overview}>
                  <div className={styles.statsRow}>
                    {[
                      { tone: 'teal', icon: <FolderKanban size={18} />, label: 'Projects', value: projects.length, sub: `${avgProgress}% avg progress` },
                      { tone: 'primary', icon: <CheckSquare size={18} />, label: 'Tasks', value: projects.reduce((s, p) => s + p.taskCount, 0), sub: `${projects.reduce((s, p) => s + p.completedTaskCount, 0)} completed` },
                      { tone: 'saffron', icon: <Users size={18} />, label: 'Members', value: members.length, sub: 'Active collaborators' },
                      { tone: 'primary', icon: <Calendar size={18} />, label: 'Meetings', value: meetings.filter((m) => m.status === 'scheduled').length, sub: 'Scheduled upcoming' },
                    ].map((st) => (
                      <div key={st.label} className={`${styles.statCard} card`}>
                        <div className={styles.statIcon} data-tone={st.tone}>{st.icon}</div>
                        <div className={styles.statLabel}>{st.label}</div>
                        <div className={styles.statValue}>{st.value}</div>
                        <div className={styles.statSub}>{st.sub}</div>
                      </div>
                    ))}
                  </div>

                  <div className={styles.overviewGrid}>
                    <div className={`${styles.panel} card`}>
                      <div className={styles.panelHead}>
                        <h2>Active Projects</h2>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('projects')}>Manage →</button>
                      </div>
                      {projects.length === 0 ? (
                        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No projects created yet.</p>
                      ) : (
                        projects.slice(0, 4).map((p) => (
                          <div key={p.id} className={styles.miniMilestone}>
                            <div style={{ flex: 1 }}>
                              <div className={styles.miniTitle}>{p.title}</div>
                              <div className={styles.miniMeta}>{p.status.replace('_', ' ')} · {p.completedTaskCount}/{p.taskCount} tasks</div>
                            </div>
                            <strong style={{ fontSize: 13, color: 'var(--color-teal)' }}>{p.progress}%</strong>
                          </div>
                        ))
                      )}
                    </div>

                    <div className={`${styles.panel} card`}>
                      <div className={styles.panelHead}>
                        <h2>Recent Activity</h2>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('activity')}>View all →</button>
                      </div>
                      {activities.length === 0 ? (
                        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No activity yet.</p>
                      ) : (
                        activities.slice(0, 5).map((act) => (
                          <div key={act.id} className={styles.miniMilestone}>
                            <div style={{ flex: 1 }}>
                              <div className={styles.miniTitle}><strong>{act.actor.name}</strong> {act.action}</div>
                              <div className={styles.miniMeta}>{relativeTime(act.createdAt)}</div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PROJECTS */}
              {tab === 'projects' && (
                <WorkspaceProjectsTab
                  workspaceId={workspaceId}
                  projects={projects}
                  members={members}
                  canManageProjects={Boolean(perms?.canManageProjects)}
                  onRefresh={loadWorkspaceCore}
                  onNotice={showNotice}
                />
              )}

              {/* TASKS */}
              {tab === 'tasks' && (
                <WorkspaceTasksTab
                  workspaceId={workspaceId}
                  projects={projects}
                  members={members}
                  canEditTasks={canEditTasks}
                  canDeleteTasks={Boolean(perms?.canManageProjects)}
                  onRefreshProjects={loadWorkspaceCore}
                  onNotice={showNotice}
                />
              )}

              {/* COMMS */}
              {tab === 'comms' && (
                <WorkspaceCommsTab
                  workspaceId={workspaceId}
                  canPostAnnouncements={Boolean(perms?.canPostAnnouncements)}
                  canComment={canComment}
                  onNotice={showNotice}
                />
              )}

              {/* MEETINGS */}
              {tab === 'meetings' && (
                <div className={styles.section}>
                  <div className={styles.sectionHead}>
                    <div>
                      <h2>Meetings ({meetings.length})</h2>
                      <p>Schedule team syncs and track upcoming calls.</p>
                    </div>
                    {canComment && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowMeetingModal(true)}>
                        <Plus size={14} /> Schedule Meeting
                      </button>
                    )}
                  </div>
                  {meetings.length === 0 ? (
                    <div className="card" style={{ padding: 40, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>
                      No meetings scheduled yet.
                    </div>
                  ) : (
                    meetings.map((m) => (
                      <div key={m.id} className="card" style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <strong style={{ fontSize: 15 }}>{m.title}</strong>
                            <span className={`badge ${m.status === 'completed' ? 'badge-teal' : m.status === 'cancelled' ? 'badge-red' : 'badge-saffron'}`}>
                              {m.status}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4 }}>
                            {formatDate(m.startsAt, true)} · {m.durationMinutes} min · Host: {m.createdBy.name}
                          </div>
                          {m.meetingUrl && (
                            <a href={m.meetingUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--color-primary)', display: 'inline-block', marginTop: 4 }}>
                              Join link →
                            </a>
                          )}
                        </div>
                        {canComment && m.status === 'scheduled' && (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleMeetingStatus(m.id, 'completed')}>
                              <Check size={13} /> Complete
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleMeetingStatus(m.id, 'cancelled')}>
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* FILES */}
              {tab === 'files' && (
                <div className={styles.section}>
                  <div className={styles.sectionHead}>
                    <div>
                      <h2>Files & Resources ({files.length})</h2>
                      <p>Upload, download, and manage workspace attachments.</p>
                    </div>
                    {canComment && (
                      <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={14} /> {uploadingFile ? 'Uploading…' : 'Upload File'}
                        <input type="file" hidden onChange={handleUploadWorkspaceFile} disabled={uploadingFile} />
                      </label>
                    )}
                  </div>
                  {files.length === 0 ? (
                    <div className="card" style={{ padding: 40, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>
                      No files uploaded yet.
                    </div>
                  ) : (
                    <div className="card">
                      {files.map((f) => (
                        <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderBottom: '1px solid var(--color-border)', gap: 12 }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{f.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                              {formatBytes(f.size)} · Uploaded by {f.uploader.name} · {relativeTime(f.createdAt)}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <a href={f.downloadUrl} className="btn btn-outline btn-sm">
                              <Download size={13} /> Download
                            </a>
                            {(f.uploader.id === user.id || perms?.canManageProjects) && (
                              <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} onClick={() => void handleDeleteFile(f.id)}>
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MEMBERS */}
              {tab === 'members' && (
                <div className={styles.section}>
                  <div className={styles.sectionHead}>
                    <div>
                      <h2>Workspace Members ({members.length})</h2>
                      <p>Search members, filter roles, and manage permissions.</p>
                    </div>
                    {perms?.canInvite && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowInviteModal(true)}>
                        <Plus size={14} /> Invite Member
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', border: '1.5px solid var(--color-border)', borderRadius: 999, background: 'var(--color-bg-elevated)', flex: 1, minWidth: 220 }}>
                      <Search size={14} style={{ color: 'var(--color-text-muted)' }} />
                      <input type="search" placeholder="Search members by name or email…" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }} />
                    </div>
                    <select className="form-input" value={memberRoleFilter} onChange={(e) => setMemberRoleFilter(e.target.value)} style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}>
                      <option value="all">All roles</option>
                      {WORKSPACE_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r === 'owner' ? 'Foreign' : r.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="card">
                    {filteredMembers.map((m) => (
                      <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--color-border)', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>
                            {m.user.name} {m.user.id === user.id && <span className="badge badge-neutral" style={{ marginLeft: 6 }}>You</span>}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                            {m.user.email} · Joined {formatDate(m.joinedAt)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {m.role === 'owner' ? (
                            <span className="badge badge-saffron"><Crown size={11} /> Foreign</span>
                          ) : perms?.canManageMembers ? (
                            <>
                              <select
                                className="form-input"
                                value={m.role}
                                onChange={(e) => void handleChangeMemberRole(m.id, e.target.value)}
                                style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                              >
                                {ASSIGNABLE_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                              </select>
                              {workspace.role === 'owner' && (
                                <button type="button" className="btn btn-outline btn-sm" title="Transfer ownership" onClick={() => setTransferTarget(m)}>
                                  <Crown size={12} /> Transfer
                                </button>
                              )}
                              <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} title="Remove member" onClick={() => setRemoveMemberTarget(m)}>
                                <UserMinus size={13} />
                              </button>
                            </>
                          ) : (
                            <span className="badge badge-neutral">{m.role.replace('_', ' ')}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INVITATIONS & JOIN REQUESTS */}
              {tab === 'invitations' && perms?.canInvite && (
                <div className={styles.section}>
                  <div className={styles.sectionHead}>
                    <div>
                      <h2>Invitations & Join Requests</h2>
                      <p>Invite Growly users, revoke or resend invitations, and review join requests.</p>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowInviteModal(true)}>
                      <Plus size={14} /> Send Invitation
                    </button>
                  </div>

                  <div className="card" style={{ padding: 18 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>Sent Invitations ({invitations.length})</h3>
                    {invitations.length === 0 ? (
                      <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No invitations sent yet.</p>
                    ) : (
                      invitations.map((inv) => (
                        <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)', gap: 12, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>
                              {inv.invitee?.name ? `${inv.invitee.name} (${inv.email})` : inv.email}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                              Role: {inv.role.replace('_', ' ')} · Status: <strong>{inv.status}</strong> · Expires {formatDate(inv.expiresAt)}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {(inv.status === 'pending' || inv.status === 'expired') && (
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleResendInvite(inv.id)}>
                                <Send size={12} /> Resend
                              </button>
                            )}
                            {inv.status === 'pending' && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleRevokeInvite(inv.id)}>
                                Revoke
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {perms.canManageRequests && (
                    <div className="card" style={{ padding: 18 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>Join Requests ({joinRequests.length})</h3>
                      {joinRequests.length === 0 ? (
                        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No join requests for this workspace.</p>
                      ) : (
                        joinRequests.map((r) => (
                          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)', gap: 12, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{r.user.name} ({r.user.email})</div>
                              <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                                Status: <strong>{r.status}</strong> · {relativeTime(r.createdAt)} {r.message ? `· "${r.message}"` : ''}
                              </div>
                            </div>
                            {r.status === 'pending' && (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button type="button" className="btn btn-teal btn-sm" onClick={() => void handleReviewJoinRequest(r.id, 'approve')}>
                                  <Check size={12} /> Approve
                                </button>
                                <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleReviewJoinRequest(r.id, 'reject')}>
                                  <X size={12} /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVITY */}
              {tab === 'activity' && (
                <div className={`${styles.activityList} card`}>
                  {activities.length === 0 ? (
                    <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>No activity history yet.</div>
                  ) : (
                    activities.map((a) => (
                      <div key={a.id} className={styles.activityRow}>
                        <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: 11, flexShrink: 0 }}>
                          {a.actor.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className={styles.activityText}>
                            <strong>{a.actor.name}</strong> {a.action}
                          </div>
                          <div className={styles.activityTime}>{relativeTime(a.createdAt)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* SETTINGS */}
              {tab === 'settings' && perms?.canManageWorkspace && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <form onSubmit={handleSaveSettings} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 800 }}>Workspace Settings</h3>
                    <div className="form-group">
                      <label className="form-label">Workspace Name</label>
                      <input type="text" required minLength={2} className="form-input" value={settingsForm.name} onChange={(e) => setSettingsForm((f) => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea rows={3} className="form-input" value={settingsForm.description} onChange={(e) => setSettingsForm((f) => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">Category</label>
                        <select className="form-input" value={settingsForm.category} onChange={(e) => setSettingsForm((f) => ({ ...f, category: e.target.value as WorkspaceCategory }))}>
                          {WORKSPACE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Purpose</label>
                        <select className="form-input" value={settingsForm.purpose} onChange={(e) => setSettingsForm((f) => ({ ...f, purpose: e.target.value as WorkspacePurpose }))}>
                          {WORKSPACE_PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Visibility</label>
                        <select className="form-input" value={settingsForm.visibility} onChange={(e) => setSettingsForm((f) => ({ ...f, visibility: e.target.value as WorkspaceVisibility }))}>
                          <option value="private">Private</option>
                          <option value="public">Public</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={savingSettings}>
                        {savingSettings ? 'Saving…' : 'Save Workspace Settings'}
                      </button>
                    </div>
                  </form>

                  <div className="card" style={{ padding: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>{workspace.status === 'archived' ? 'Restore Workspace' : 'Archive Workspace'}</h4>
                      <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Archived workspaces stay read-safe and move to the Archived filter.</p>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleArchiveToggle()}>
                      {workspace.status === 'archived' ? <><RotateCcw size={13} /> Restore</> : <><Archive size={13} /> Archive</>}
                    </button>
                  </div>

                  {perms.canDeleteWorkspace && (
                    <div className="card" style={{ padding: 22, borderColor: 'var(--color-red)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                      <div>
                        <h4 style={{ fontWeight: 700, color: 'var(--color-red)' }}>Delete Workspace</h4>
                        <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Permanently remove this workspace and all projects, tasks, and files.</p>
                      </div>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDeleteWs(true)}>
                        <Trash2 size={13} /> Delete Workspace
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      <Modal open={showInviteModal} title="Invite Member to Workspace" onClose={() => setShowInviteModal(false)}>
        <form onSubmit={handleSendInvite} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Search Growly Users</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email…"
              value={userQuery}
              onChange={(e) => { setUserQuery(e.target.value); setSelectedUser(null); }}
            />
            {userResults.length > 0 && (
              <div style={{ border: '1px solid var(--color-border)', borderRadius: 8, maxHeight: 150, overflowY: 'auto', marginTop: 6 }}>
                {userResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => { setSelectedUser(u); setInviteEmail(u.email ?? ''); }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 12px',
                      border: 'none',
                      borderBottom: '1px solid var(--color-border)',
                      background: selectedUser?.id === u.id ? 'var(--color-primary-subtle)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--color-text)',
                    }}
                  >
                    <strong>{u.name}</strong> — {u.email}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Or Enter User Email *</label>
            <input
              type="email"
              required={!selectedUser}
              className="form-input"
              placeholder="member@example.com"
              value={inviteEmail}
              onChange={(e) => { setInviteEmail(e.target.value); setSelectedUser(null); }}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Workspace Role *</label>
            <select className="form-input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as Exclude<WorkspaceRole, 'owner'>)}>
              {ASSIGNABLE_ROLES.filter((r) => !(workspace.role === 'project_manager' && r.value === 'admin')).map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Message (optional)</label>
            <textarea rows={2} className="form-input" placeholder="Join our sprint workspace!" value={inviteMessage} onChange={(e) => setInviteMessage(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowInviteModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={inviting}>
              <Mail size={13} /> {inviting ? 'Sending…' : 'Send Invitation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Meeting Modal */}
      <Modal open={showMeetingModal} title="Schedule Meeting" onClose={() => setShowMeetingModal(false)}>
        <form onSubmit={handleScheduleMeeting} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required minLength={2} className="form-input" placeholder="Meeting title" value={meetingForm.title} onChange={(e) => setMeetingForm((f) => ({ ...f, title: e.target.value }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
            <input type="datetime-local" required className="form-input" value={meetingForm.startsAt} onChange={(e) => setMeetingForm((f) => ({ ...f, startsAt: e.target.value }))} />
            <input type="number" min={5} max={480} className="form-input" value={meetingForm.durationMinutes} onChange={(e) => setMeetingForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))} />
          </div>
          <input type="url" className="form-input" placeholder="Meeting URL (optional)" value={meetingForm.meetingUrl} onChange={(e) => setMeetingForm((f) => ({ ...f, meetingUrl: e.target.value }))} />
          <textarea rows={2} className="form-input" placeholder="Agenda / notes" value={meetingForm.notes} onChange={(e) => setMeetingForm((f) => ({ ...f, notes: e.target.value }))} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowMeetingModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Schedule</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeMemberTarget)}
        title="Remove Member"
        message={`Remove ${removeMemberTarget?.user.name} from this workspace?`}
        confirmLabel="Remove Member"
        danger
        busy={confirmBusy}
        onCancel={() => setRemoveMemberTarget(null)}
        onConfirm={() => void handleRemoveMember()}
      />
      <ConfirmDialog
        open={Boolean(transferTarget)}
        title="Transfer Foreign Role"
        message={`Make ${transferTarget?.user.name} the Workspace Foreign? Your role will change to Workspace Admin.`}
        confirmLabel="Transfer Foreign Role"
        busy={confirmBusy}
        onCancel={() => setTransferTarget(null)}
        onConfirm={() => void handleTransferOwnership()}
      />
      <ConfirmDialog
        open={confirmDeleteWs}
        title="Delete Workspace"
        message={`Permanently delete "${workspace.name}" and all projects, tasks, and attachments?`}
        confirmLabel="Delete Workspace"
        danger
        busy={confirmBusy}
        onCancel={() => setConfirmDeleteWs(false)}
        onConfirm={() => void handleDeleteWorkspace()}
      />
      <ConfirmDialog
        open={confirmLeaveWs}
        title="Leave Workspace"
        message={`Leave "${workspace.name}"?`}
        confirmLabel="Leave Workspace"
        danger
        busy={confirmBusy}
        onCancel={() => setConfirmLeaveWs(false)}
        onConfirm={() => void handleLeaveWorkspace()}
      />
    </AppShell>
  );
}

export default function WorkspaceDetailPage() {
  return (
    <Suspense fallback={<AppShell><div className={styles.inner}><div className="card" style={{ padding: 48, textAlign: 'center' }}>Loading workspace…</div></div></AppShell>}>
      <WorkspaceDetailContent />
    </Suspense>
  );
}
