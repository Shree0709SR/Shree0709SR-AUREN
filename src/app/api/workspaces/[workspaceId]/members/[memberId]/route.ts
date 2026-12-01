import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { membershipDTO } from '@/server/serialize';
import { logActivity, notifyUsers } from '@/server/services';
import { memberRoleSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string; memberId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId, memberId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin']);
    if (!Types.ObjectId.isValid(memberId)) throw errors.notFound('Member');

    const { role } = await parseJson(request, memberRoleSchema);
    const target = await WorkspaceMembershipModel.findOne({
      _id: new Types.ObjectId(memberId),
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    });
    if (!target) throw errors.notFound('Member');

    if (target.role === 'owner') {
      throw errors.forbidden('Workspace owner role cannot be modified directly. Use ownership transfer.');
    }
    if (access.role === 'admin' && (target.role === 'admin' || role === 'admin')) {
      throw errors.forbidden('Only the workspace owner can manage admin roles.');
    }

    target.role = role;
    await target.save();
    await target.populate('userId', 'name email headline city avatar');

    await Promise.all([
      logActivity(
        workspaceId,
        access.auth.userId,
        `changed member role to ${role}`,
        'member',
        target._id,
      ),
      notifyUsers([String(target.userId._id ?? target.userId)], {
        type: 'member_role_changed',
        title: `Role updated in ${String(access.workspace.name)}`,
        body: `Your workspace role is now ${role.replace('_', ' ')}.`,
        href: `/work/${workspaceId}?tab=members`,
        workspaceId,
      }),
    ]);

    return ok({ member: membershipDTO(target.toObject()) });
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId, memberId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin']);
    if (!Types.ObjectId.isValid(memberId)) throw errors.notFound('Member');

    const target = await WorkspaceMembershipModel.findOne({
      _id: new Types.ObjectId(memberId),
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    });
    if (!target) throw errors.notFound('Member');

    if (target.role === 'owner') {
      throw errors.forbidden('Workspace owner cannot be removed.');
    }
    if (access.role === 'admin' && target.role === 'admin') {
      throw errors.forbidden('Only the workspace owner can remove another admin.');
    }

    target.status = 'left';
    await target.save();

    const activeCount = await WorkspaceMembershipModel.countDocuments({
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    });
    await WorkspaceModel.updateOne(
      { _id: new Types.ObjectId(workspaceId) },
      { $set: { memberCount: activeCount } },
    );

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, 'removed a workspace member', 'member', target._id),
      notifyUsers([String(target.userId)], {
        type: 'member_role_changed',
        title: `Removed from ${String(access.workspace.name)}`,
        body: 'You are no longer a member of this workspace.',
        href: '/work',
        workspaceId,
      }),
    ]);

    return ok({ removed: true, memberId });
  });
}
