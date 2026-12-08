// Shared, serializable DTOs used by both API route handlers and client components.
// Database documents never cross this boundary directly.

export const WORKSPACE_ROLES = ['owner', 'admin', 'project_manager', 'member', 'viewer'] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const WORKSPACE_VISIBILITIES = ['private', 'public'] as const;
export type WorkspaceVisibility = (typeof WORKSPACE_VISIBILITIES)[number];

export const WORKSPACE_STATUSES = ['active', 'archived'] as const;
export type WorkspaceStatus = (typeof WORKSPACE_STATUSES)[number];

export const WORKSPACE_CATEGORIES = ['project', 'learning', 'business', 'community', 'other'] as const;
export type WorkspaceCategory = (typeof WORKSPACE_CATEGORIES)[number];

export const WORKSPACE_PURPOSES = ['client-work', 'internal-team', 'learning-group', 'community', 'other'] as const;
export type WorkspacePurpose = (typeof WORKSPACE_PURPOSES)[number];

export const PROJECT_STATUSES = ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'under_review', 'completed', 'blocked'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const STAGE_STATUSES = ['pending', 'in_progress', 'completed'] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'rejected', 'expired', 'revoked'] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const JOIN_REQUEST_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type JoinRequestStatus = (typeof JOIN_REQUEST_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'workspace_invitation', 'invitation_accepted', 'invitation_rejected',
  'join_request', 'join_request_approved', 'join_request_rejected',
  'new_member', 'task_assigned', 'task_updated', 'task_completed',
  'task_due', 'project_created', 'project_updated', 'announcement',
  'mention', 'comment', 'poll', 'member_role_changed',
  'new_follower', 'connection_request', 'connection_accepted',
  'swap_request', 'swap_accepted', 'swap_rejected', 'swap_session_scheduled',
  'swap_session_reminder', 'event_registration', 'event_registration_approved',
  'event_registration_rejected', 'event_registration_waitlisted',
  'event_published', 'course_enrolled', 'course_updated',
  'post_like', 'post_comment', 'post_shared',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface UserSummaryDTO {
  id: string;
  name: string;
  email?: string;
  headline?: string;
  city?: string;
  avatar?: string;
}

export interface WorkspacePermissions {
  canManageWorkspace: boolean;
  canDeleteWorkspace: boolean;
  canManageMembers: boolean;
  canInvite: boolean;
  canManageProjects: boolean;
  canPostAnnouncements: boolean;
  canManageRequests: boolean;
}

export interface WorkspaceDTO {
  id: string;
  identifier: string;
  name: string;
  description: string;
  category: WorkspaceCategory;
  purpose: WorkspacePurpose;
  visibility: WorkspaceVisibility;
  status: WorkspaceStatus;
  logoUrl?: string;
  ownerId: string;
  memberCount: number;
  projectCount: number;
  createdAt: string;
  updatedAt: string;
  role?: WorkspaceRole;
  permissions?: WorkspacePermissions;
}

export interface MembershipDTO {
  id: string;
  workspaceId: string;
  user: UserSummaryDTO;
  role: WorkspaceRole;
  status: 'active' | 'left';
  joinedAt: string;
}

export interface InvitationDTO {
  id: string;
  workspaceId: string;
  workspaceName?: string;
  email: string;
  role: WorkspaceRole;
  message?: string;
  status: InvitationStatus;
  expiresAt: string;
  invitedBy: UserSummaryDTO;
  invitee?: UserSummaryDTO;
  createdAt: string;
}

export interface JoinRequestDTO {
  id: string;
  workspaceId: string;
  workspaceName?: string;
  user: UserSummaryDTO;
  message?: string;
  status: JoinRequestStatus;
  reviewedBy?: UserSummaryDTO;
  createdAt: string;
  reviewedAt?: string;
}

export interface ProjectDTO {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  category: string;
  startDate?: string;
  deadline?: string;
  priority: Priority;
  status: ProjectStatus;
  manager: UserSummaryDTO;
  members: UserSummaryDTO[];
  progress: number;
  taskCount: number;
  completedTaskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StageDTO {
  id: string;
  projectId: string;
  workspaceId: string;
  title: string;
  description: string;
  deadline?: string;
  order: number;
  assignee?: UserSummaryDTO;
  status: StageStatus;
  completedAt?: string;
  createdAt: string;
}

export interface TaskDTO {
  id: string;
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  deadline?: string;
  assignee?: UserSummaryDTO;
  tags: string[];
  dependsOn: string[];
  blocks: string[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentDTO {
  id: string;
  workspaceId: string;
  targetType: 'discussion' | 'task' | 'project' | 'announcement';
  targetId: string;
  parentId?: string;
  author: UserSummaryDTO;
  body: string;
  mentions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionDTO {
  id: string;
  workspaceId: string;
  projectId?: string;
  channel: string;
  title: string;
  createdBy: UserSummaryDTO;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementDTO {
  id: string;
  workspaceId: string;
  projectId?: string;
  title: string;
  body: string;
  author: UserSummaryDTO;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PollOptionDTO {
  id: string;
  label: string;
  votes: number;
  myVote: boolean;
}

export interface PollDTO {
  id: string;
  workspaceId: string;
  projectId?: string;
  question: string;
  options: PollOptionDTO[];
  totalVotes: number;
  status: 'open' | 'closed';
  closesAt?: string;
  author: UserSummaryDTO;
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  workspaceId?: string;
  projectId?: string;
  taskId?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityDTO {
  id: string;
  workspaceId: string;
  actor: UserSummaryDTO;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: string;
}

export interface FileAttachmentDTO {
  id: string;
  workspaceId: string;
  projectId?: string;
  taskId?: string;
  name: string;
  mimeType: string;
  size: number;
  uploader: UserSummaryDTO;
  downloadUrl: string;
  createdAt: string;
}

export interface MeetingDTO {
  id: string;
  workspaceId: string;
  projectId?: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  meetingUrl?: string;
  notes?: string;
  createdBy: UserSummaryDTO;
  attendeeIds: string[];
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DashboardProjectDTO {
  id: string;
  workspaceId: string;
  workspaceName: string;
  title: string;
  category: string;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  currentStage?: string;
  taskCount: number;
  completedTaskCount: number;
  memberCount: number;
  deadline?: string;
}

export interface DashboardTeamMemberDTO {
  id: string;
  name: string;
  headline?: string;
  avatar?: string;
  role: WorkspaceRole;
  workspaceId: string;
  workspaceName: string;
}

export interface DashboardDTO {
  stats: {
    totalWorkspaces: number;
    ownedWorkspaces: number;
    joinedWorkspaces: number;
    pendingInvitations: number;
    pendingJoinRequests: number;
    activeProjects: number;
    assignedTasks: number;
    pendingTasks: number;
    completedTasks: number;
    overdueTasks: number;
    teamMembers: number;
    unreadNotifications: number;
  };
  workspaces: WorkspaceDTO[];
  currentProjects: DashboardProjectDTO[];
  invitations: InvitationDTO[];
  joinRequests: JoinRequestDTO[];
  assignedTasks: TaskDTO[];
  pendingTasks: TaskDTO[];
  completedTasks: TaskDTO[];
  upcomingDeadlines: TaskDTO[];
  teamMembers: DashboardTeamMemberDTO[];
  recentActivity: ActivityDTO[];
  recentNotifications: NotificationDTO[];
}
