import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser, type AuthContext } from '@/server/auth/session';
import { errors } from '@/server/http';
import ProjectModel from '@/server/models/Project';
import WorkspaceModel from '@/server/models/Workspace';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import type { WorkspacePermissions, WorkspaceRole } from '@/types/work';

export const ALL_ROLES: WorkspaceRole[] = ['owner', 'admin', 'project_manager', 'member', 'viewer'];
export const MANAGER_ROLES: WorkspaceRole[] = ['owner', 'admin', 'project_manager'];
export const ADMIN_ROLES: WorkspaceRole[] = ['owner', 'admin'];

export interface WorkspaceAccess {
  auth: AuthContext;
  workspace: Record<string, unknown>;
  membership: Record<string, unknown>;
  role: WorkspaceRole;
  permissions: WorkspacePermissions;
}

function validId(value: string): boolean {
  return Types.ObjectId.isValid(value);
}

export function rolePermissions(role: WorkspaceRole): WorkspacePermissions {
  const isOwner = role === 'owner';
  const isAdmin = role === 'owner' || role === 'admin';
  const isManager = isAdmin || role === 'project_manager';
  return {
    canManageWorkspace: isAdmin,
    canDeleteWorkspace: isOwner,
    canManageMembers: isAdmin,
    canInvite: isManager,
    canManageProjects: isManager,
    canPostAnnouncements: isManager,
    canManageRequests: isAdmin,
  };
}

export async function findMembership(workspaceId: string, userId: string) {
  if (!validId(workspaceId) || !validId(userId)) return null;
  return WorkspaceMembershipModel.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(userId),
    status: 'active',
  }).lean();
}

/** Requires a signed-in user who is an active member of the workspace. */
export async function requireWorkspaceAccess(
  req: NextRequest,
  workspaceId: string,
  allowedRoles?: WorkspaceRole[],
): Promise<WorkspaceAccess> {
  const auth = await requireUser(req);
  if (!validId(workspaceId)) throw errors.notFound('Workspace');
  const [workspace, membership] = await Promise.all([
    WorkspaceModel.findById(workspaceId).lean(),
    findMembership(workspaceId, auth.userId),
  ]);
  if (!workspace || !membership) {
    throw errors.forbidden('You are not a member of this workspace.');
  }
  const role = String(membership.role) as WorkspaceRole;
  if (allowedRoles && !allowedRoles.includes(role)) {
    throw errors.forbidden('Your workspace role does not allow this action.');
  }
  return {
    auth,
    workspace: workspace as unknown as Record<string, unknown>,
    membership: membership as unknown as Record<string, unknown>,
    role,
    permissions: rolePermissions(role),
  };
}

/** Allows public workspace reads to non-members, but always requires sign-in. */
export async function requireWorkspaceRead(
  req: NextRequest,
  workspaceId: string,
): Promise<WorkspaceAccess | null> {
  const auth = await requireUser(req);
  if (!validId(workspaceId)) throw errors.notFound('Workspace');
  const workspace = await WorkspaceModel.findById(workspaceId).lean();
  if (!workspace) throw errors.notFound('Workspace');
  const membership = await findMembership(workspaceId, auth.userId);
  if (!membership && workspace.visibility !== 'public') {
    throw errors.forbidden('You are not a member of this workspace.');
  }
  if (!membership) return null;
  const role = String(membership.role) as WorkspaceRole;
  return {
    auth,
    workspace: workspace as unknown as Record<string, unknown>,
    membership: membership as unknown as Record<string, unknown>,
    role,
    permissions: rolePermissions(role),
  };
}

export async function requireProjectAccess(
  req: NextRequest,
  workspaceId: string,
  projectId: string,
  allowedRoles?: WorkspaceRole[],
) {
  const access = await requireWorkspaceAccess(req, workspaceId, allowedRoles);
  if (!validId(projectId)) throw errors.notFound('Project');
  const project = await ProjectModel.findOne({
    _id: new Types.ObjectId(projectId),
    workspaceId: new Types.ObjectId(workspaceId),
  }).lean();
  if (!project) throw errors.notFound('Project');
  return { ...access, project: project as unknown as Record<string, unknown> };
}
