import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ActivityLogModel from '@/server/models/ActivityLog';
import NotificationModel from '@/server/models/Notification';
import ProjectModel from '@/server/models/Project';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceJoinRequestModel from '@/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import {
  activityDTO, invitationDTO, joinRequestDTO, notificationDTO, taskDTO, workspaceDTO,
} from '@/server/serialize';
import { emitDueTaskReminders } from '@/server/services';
import type { DashboardDTO, WorkspaceRole } from '@/types/work';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    // Generate any due-within-24h reminders without duplicating recent ones.
    await emitDueTaskReminders(auth.userId);

    const userObjectId = new Types.ObjectId(auth.userId);
    const memberships = await WorkspaceMembershipModel.find({
      userId: userObjectId,
      status: 'active',
    }).lean();

    const roleByWorkspace = new Map<string, WorkspaceRole>();
    const memberWorkspaceIds: Types.ObjectId[] = [];
    for (const m of memberships) {
      const wsId = String(m.workspaceId);
      roleByWorkspace.set(wsId, String(m.role) as WorkspaceRole);
      memberWorkspaceIds.push(new Types.ObjectId(wsId));
    }

    const adminWorkspaceIds = memberships
      .filter((m) => m.role === 'owner' || m.role === 'admin')
      .map((m) => new Types.ObjectId(String(m.workspaceId)));

    const now = new Date();
    const nextTwoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const [
      workspaces,
      invitations,
      joinRequests,
      activeProjectsCount,
      assignedTasks,
      overdueTasksCount,
      upcomingDeadlines,
      recentActivity,
      recentNotifications,
      unreadNotificationsCount,
    ] = await Promise.all([
      WorkspaceModel.find({ _id: { $in: memberWorkspaceIds }, status: 'active' })
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean(),
      WorkspaceInvitationModel.find({
        $or: [{ userId: userObjectId }, { email: auth.user.email.toLowerCase() }],
        status: 'pending',
        expiresAt: { $gt: now },
      })
        .populate('invitedBy', 'name email headline city avatar')
        .populate('workspaceId', 'name')
        .sort({ createdAt: -1 })
        .lean(),
      adminWorkspaceIds.length
        ? WorkspaceJoinRequestModel.find({
            workspaceId: { $in: adminWorkspaceIds },
            status: 'pending',
          })
            .populate('userId', 'name email headline city avatar')
            .populate('workspaceId', 'name')
            .sort({ createdAt: -1 })
            .lean()
        : Promise.resolve([]),
      memberWorkspaceIds.length
        ? ProjectModel.countDocuments({
            workspaceId: { $in: memberWorkspaceIds },
            status: { $in: ['planning', 'in_progress'] },
          })
        : Promise.resolve(0),
      TaskModel.find({
        workspaceId: { $in: memberWorkspaceIds },
        assigneeId: userObjectId,
        status: { $ne: 'completed' },
      })
        .populate('assigneeId', 'name email headline city avatar')
        .sort({ deadline: 1, updatedAt: -1 })
        .limit(12)
        .lean(),
      TaskModel.countDocuments({
        workspaceId: { $in: memberWorkspaceIds },
        assigneeId: userObjectId,
        status: { $ne: 'completed' },
        deadline: { $lt: now },
      }),
      TaskModel.find({
        workspaceId: { $in: memberWorkspaceIds },
        status: { $ne: 'completed' },
        deadline: { $gte: now, $lte: nextTwoWeeks },
      })
        .populate('assigneeId', 'name email headline city avatar')
        .sort({ deadline: 1 })
        .limit(10)
        .lean(),
      memberWorkspaceIds.length
        ? ActivityLogModel.find({ workspaceId: { $in: memberWorkspaceIds } })
            .populate('actorId', 'name email headline city avatar')
            .sort({ createdAt: -1 })
            .limit(12)
            .lean()
        : Promise.resolve([]),
      NotificationModel.find({ userId: userObjectId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      NotificationModel.countDocuments({ userId: userObjectId, readAt: null }),
    ]);

    const allTaskIds = [...assignedTasks, ...upcomingDeadlines].map((t) => t._id);
    const deps = allTaskIds.length
      ? await TaskDependencyModel.find({
          $or: [{ taskId: { $in: allTaskIds } }, { dependsOnTaskId: { $in: allTaskIds } }],
        }).lean()
      : [];

    const dependsMap = new Map<string, string[]>();
    const blocksMap = new Map<string, string[]>();
    for (const d of deps) {
      const tId = String(d.taskId);
      const depId = String(d.dependsOnTaskId);
      dependsMap.set(tId, [...(dependsMap.get(tId) ?? []), depId]);
      blocksMap.set(depId, [...(blocksMap.get(depId) ?? []), tId]);
    }

    const ownedWorkspaces = workspaces.filter((ws) => String(ws.ownerId) === auth.userId).length;
    const joinedWorkspaces = workspaces.length - ownedWorkspaces;

    const payload: DashboardDTO = {
      stats: {
        totalWorkspaces: workspaces.length,
        ownedWorkspaces,
        joinedWorkspaces,
        pendingInvitations: invitations.length,
        pendingJoinRequests: joinRequests.length,
        activeProjects: activeProjectsCount,
        assignedTasks: assignedTasks.length,
        overdueTasks: overdueTasksCount,
        unreadNotifications: unreadNotificationsCount,
      },
      workspaces: workspaces.map((ws) => workspaceDTO(ws, roleByWorkspace.get(String(ws._id)))),
      invitations: invitations.map((inv) => {
        const ws = inv.workspaceId as unknown as { _id?: Types.ObjectId; name?: string } | null;
        return invitationDTO(
          { ...inv, workspaceId: ws?._id ?? inv.workspaceId },
          ws?.name,
        );
      }),
      joinRequests: joinRequests.map((reqDoc) => {
        const ws = reqDoc.workspaceId as unknown as { _id?: Types.ObjectId; name?: string } | null;
        return joinRequestDTO(
          { ...reqDoc, workspaceId: ws?._id ?? reqDoc.workspaceId },
          ws?.name,
        );
      }),
      assignedTasks: assignedTasks.map((t) =>
        taskDTO(t, {
          dependsOn: dependsMap.get(String(t._id)) ?? [],
          blocks: blocksMap.get(String(t._id)) ?? [],
        }),
      ),
      upcomingDeadlines: upcomingDeadlines.map((t) =>
        taskDTO(t, {
          dependsOn: dependsMap.get(String(t._id)) ?? [],
          blocks: blocksMap.get(String(t._id)) ?? [],
        }),
      ),
      recentActivity: recentActivity.map((act) => activityDTO(act)),
      recentNotifications: recentNotifications.map((notif) => notificationDTO(notif)),
    };

    return ok(payload);
  });
}
