import type {
  ActivityDTO, AnnouncementDTO, CommentDTO, DiscussionDTO, FileAttachmentDTO,
  InvitationDTO, JoinRequestDTO, MeetingDTO, MembershipDTO, NotificationDTO,
  PollDTO, ProjectDTO, StageDTO, TaskDTO, UserSummaryDTO, WorkspaceDTO,
  WorkspacePermissions, WorkspaceRole,
} from '@/types/work';

type Lean = Record<string, unknown>;

function record(value: unknown): Lean | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Lean) : null;
}

export function toId(value: unknown): string {
  return value == null ? '' : String(value);
}

export function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function userSummary(value: unknown): UserSummaryDTO | undefined {
  const user = record(value);
  if (!user) return undefined;
  const id = toId(user._id ?? user.id);
  if (!id) return undefined;
  return {
    id,
    name: String(user.name ?? 'Unknown user'),
    email: user.email ? String(user.email) : undefined,
    headline: user.headline ? String(user.headline) : undefined,
    city: user.city ? String(user.city) : undefined,
    avatar: user.avatar ? String(user.avatar) : undefined,
  };
}

export function authUserDTO(value: unknown) {
  const user = record(value)!;
  const role = String(user.role ?? 'personal') as 'personal' | 'educator' | 'company_admin' | 'advertiser';
  const email = String(user.email ?? '');
  const contexts: Array<{ type: typeof role; label: string }> = [
    { type: 'personal', label: 'Personal' },
  ];
  if (role === 'educator') contexts.push({ type: 'educator', label: 'Educator' });
  if (role === 'company_admin') contexts.push({ type: 'company_admin', label: 'Company workspace' });
  if (role === 'advertiser') contexts.push({ type: 'advertiser', label: 'Business workspace' });
  return {
    ...userSummary(user)!,
    email,
    phone: user.phone ? String(user.phone) : undefined,
    phoneCountryCode: user.phoneCountryCode ? String(user.phoneCountryCode) : 'IN',
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    role,
    swapCredits: Number(user.swapCredits ?? 0),
    profileStrength: Number(user.profileStrength ?? 15),
    isVerified: Boolean(user.isVerified),
    isDemo: Boolean(user.isDemo) || /@demo\.hunar\.in$/i.test(email) || /@auren\.demo$/i.test(email),
    contexts,
    onboardingComplete: Boolean(user.onboardingComplete),
    intent: user.intent ? String(user.intent) : undefined,
  };
}

export function permissionsFor(role?: WorkspaceRole): WorkspacePermissions {
  if (role === 'owner') {
    return {
      canManageWorkspace: true, canDeleteWorkspace: true, canManageMembers: true,
      canInvite: true, canManageProjects: true, canPostAnnouncements: true,
      canManageRequests: true,
    };
  }
  if (role === 'admin') {
    return {
      canManageWorkspace: true, canDeleteWorkspace: false, canManageMembers: true,
      canInvite: true, canManageProjects: true, canPostAnnouncements: true,
      canManageRequests: true,
    };
  }
  if (role === 'project_manager') {
    return {
      canManageWorkspace: false, canDeleteWorkspace: false, canManageMembers: false,
      canInvite: true, canManageProjects: true, canPostAnnouncements: true,
      canManageRequests: false,
    };
  }
  return {
    canManageWorkspace: false, canDeleteWorkspace: false, canManageMembers: false,
    canInvite: false, canManageProjects: false, canPostAnnouncements: false,
    canManageRequests: false,
  };
}

export function workspaceDTO(
  value: unknown,
  role?: WorkspaceRole,
  counts?: { memberCount?: number; projectCount?: number },
): WorkspaceDTO {
  const ws = record(value)!;
  return {
    id: toId(ws._id),
    identifier: String(ws.identifier ?? ''),
    name: String(ws.name ?? ''),
    description: String(ws.description ?? ''),
    category: String(ws.category ?? 'other') as WorkspaceDTO['category'],
    purpose: String(ws.purpose ?? 'other') as WorkspaceDTO['purpose'],
    visibility: String(ws.visibility ?? 'private') as WorkspaceDTO['visibility'],
    status: String(ws.status ?? 'active') as WorkspaceDTO['status'],
    logoUrl: ws.logoUrl ? String(ws.logoUrl) : undefined,
    ownerId: toId(ws.ownerId),
    memberCount: counts?.memberCount ?? Number(ws.memberCount ?? 0),
    projectCount: counts?.projectCount ?? Number(ws.projectCount ?? 0),
    createdAt: toIso(ws.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(ws.updatedAt) ?? new Date().toISOString(),
    role,
    permissions: permissionsFor(role),
  };
}

export function membershipDTO(value: unknown): MembershipDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    user: userSummary(item.userId)!,
    role: String(item.role) as WorkspaceRole,
    status: String(item.status ?? 'active') as MembershipDTO['status'],
    joinedAt: toIso(item.joinedAt) ?? toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function invitationDTO(value: unknown, workspaceName?: string): InvitationDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    workspaceName: workspaceName ?? (item.workspaceName ? String(item.workspaceName) : undefined),
    email: String(item.email ?? ''),
    role: String(item.role) as WorkspaceRole,
    message: item.message ? String(item.message) : undefined,
    status: String(item.status) as InvitationDTO['status'],
    expiresAt: toIso(item.expiresAt) ?? new Date().toISOString(),
    invitedBy: userSummary(item.invitedBy)!,
    invitee: userSummary(item.invitee),
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function joinRequestDTO(value: unknown, workspaceName?: string): JoinRequestDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    workspaceName: workspaceName ?? (item.workspaceName ? String(item.workspaceName) : undefined),
    user: userSummary(item.userId)!,
    message: item.message ? String(item.message) : undefined,
    status: String(item.status) as JoinRequestDTO['status'],
    reviewedBy: userSummary(item.reviewedBy),
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
    reviewedAt: toIso(item.reviewedAt),
  };
}

export function projectDTO(
  value: unknown,
  counts?: { taskCount?: number; completedTaskCount?: number },
): ProjectDTO {
  const project = record(value)!;
  return {
    id: toId(project._id),
    workspaceId: toId(project.workspaceId),
    title: String(project.title ?? ''),
    description: String(project.description ?? ''),
    category: String(project.category ?? 'general'),
    startDate: toIso(project.startDate),
    deadline: toIso(project.deadline),
    priority: String(project.priority) as ProjectDTO['priority'],
    status: String(project.status) as ProjectDTO['status'],
    manager: userSummary(project.managerId)!,
    members: Array.isArray(project.memberIds)
      ? project.memberIds.map(userSummary).filter(Boolean) as UserSummaryDTO[]
      : [],
    progress: Number(project.progress ?? 0),
    taskCount: counts?.taskCount ?? 0,
    completedTaskCount: counts?.completedTaskCount ?? 0,
    createdAt: toIso(project.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(project.updatedAt) ?? new Date().toISOString(),
  };
}

export function stageDTO(value: unknown): StageDTO {
  const stage = record(value)!;
  return {
    id: toId(stage._id),
    projectId: toId(stage.projectId),
    workspaceId: toId(stage.workspaceId),
    title: String(stage.title ?? ''),
    description: String(stage.description ?? ''),
    deadline: toIso(stage.deadline),
    order: Number(stage.order ?? 0),
    assignee: userSummary(stage.assigneeId),
    status: String(stage.status) as StageDTO['status'],
    completedAt: toIso(stage.completedAt),
    createdAt: toIso(stage.createdAt) ?? new Date().toISOString(),
  };
}

export function taskDTO(
  value: unknown,
  relations?: { dependsOn?: string[]; blocks?: string[] },
): TaskDTO {
  const task = record(value)!;
  return {
    id: toId(task._id),
    workspaceId: toId(task.workspaceId),
    projectId: toId(task.projectId),
    title: String(task.title ?? ''),
    description: String(task.description ?? ''),
    status: String(task.status) as TaskDTO['status'],
    priority: String(task.priority) as TaskDTO['priority'],
    deadline: toIso(task.deadline),
    assignee: userSummary(task.assigneeId),
    tags: Array.isArray(task.tags) ? task.tags.map((tag) => String(tag)) : [],
    dependsOn: relations?.dependsOn ?? [],
    blocks: relations?.blocks ?? [],
    completedAt: toIso(task.completedAt),
    createdAt: toIso(task.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(task.updatedAt) ?? new Date().toISOString(),
  };
}

export function commentDTO(value: unknown): CommentDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    targetType: String(item.targetType) as CommentDTO['targetType'],
    targetId: toId(item.targetId),
    parentId: toIso(item.parentId) ?? (item.parentId ? toId(item.parentId) : undefined),
    author: userSummary(item.authorId)!,
    body: String(item.body ?? ''),
    mentions: Array.isArray(item.mentions)
      ? item.mentions.map(toId).filter(Boolean)
      : [],
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(item.updatedAt) ?? new Date().toISOString(),
  };
}

export function discussionDTO(value: unknown, messageCount = 0): DiscussionDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    projectId: item.projectId ? toId(item.projectId) : undefined,
    channel: String(item.channel ?? 'general'),
    title: String(item.title ?? ''),
    createdBy: userSummary(item.createdBy)!,
    messageCount,
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(item.updatedAt) ?? new Date().toISOString(),
  };
}

export function announcementDTO(value: unknown): AnnouncementDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    projectId: item.projectId ? toId(item.projectId) : undefined,
    title: String(item.title ?? ''),
    body: String(item.body ?? ''),
    author: userSummary(item.authorId)!,
    pinned: Boolean(item.pinned),
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
    updatedAt: toIso(item.updatedAt) ?? new Date().toISOString(),
  };
}

export function pollDTO(value: unknown, viewerId: string): PollDTO {
  const item = record(value)!;
  const options = Array.isArray(item.options) ? item.options : [];
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    projectId: item.projectId ? toId(item.projectId) : undefined,
    question: String(item.question ?? ''),
    options: options.map((option) => {
      const row = record(option)!;
      const voters = Array.isArray(row.voterIds) ? row.voterIds.map(toId) : [];
      return {
        id: String(row.id ?? ''),
        label: String(row.label ?? ''),
        votes: voters.length,
        myVote: voters.includes(viewerId),
      };
    }),
    totalVotes: options.reduce((sum, option) => {
      const row = record(option);
      return sum + (row && Array.isArray(row.voterIds) ? row.voterIds.length : 0);
    }, 0),
    status: String(item.status) as PollDTO['status'],
    closesAt: toIso(item.closesAt),
    author: userSummary(item.createdBy)!,
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function notificationDTO(value: unknown): NotificationDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    type: String(item.type) as NotificationDTO['type'],
    title: String(item.title ?? ''),
    body: String(item.body ?? ''),
    href: item.href ? String(item.href) : undefined,
    workspaceId: item.workspaceId ? toId(item.workspaceId) : undefined,
    projectId: item.projectId ? toId(item.projectId) : undefined,
    taskId: item.taskId ? toId(item.taskId) : undefined,
    read: Boolean(item.readAt),
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function activityDTO(value: unknown): ActivityDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    actor: userSummary(item.actorId)!,
    action: String(item.action ?? ''),
    targetType: String(item.targetType ?? ''),
    targetId: item.targetId ? toId(item.targetId) : undefined,
    details: item.details ? String(item.details) : undefined,
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function attachmentDTO(value: unknown): FileAttachmentDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    projectId: item.projectId ? toId(item.projectId) : undefined,
    taskId: item.taskId ? toId(item.taskId) : undefined,
    name: String(item.originalName ?? ''),
    mimeType: String(item.mimeType ?? 'application/octet-stream'),
    size: Number(item.size ?? 0),
    uploader: userSummary(item.uploaderId)!,
    downloadUrl: `/api/attachments/${toId(item._id)}/download`,
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}

export function meetingDTO(value: unknown): MeetingDTO {
  const item = record(value)!;
  return {
    id: toId(item._id),
    workspaceId: toId(item.workspaceId),
    projectId: item.projectId ? toId(item.projectId) : undefined,
    title: String(item.title ?? ''),
    startsAt: toIso(item.startsAt) ?? new Date().toISOString(),
    durationMinutes: Number(item.durationMinutes ?? 30),
    meetingUrl: item.meetingUrl ? String(item.meetingUrl) : undefined,
    notes: item.notes ? String(item.notes) : undefined,
    createdBy: userSummary(item.createdBy)!,
    attendeeIds: Array.isArray(item.attendeeIds) ? item.attendeeIds.map(toId) : [],
    status: String(item.status) as MeetingDTO['status'],
    createdAt: toIso(item.createdAt) ?? new Date().toISOString(),
  };
}
