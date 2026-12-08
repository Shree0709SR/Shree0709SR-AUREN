import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ActivityLogModel from '@/server/models/ActivityLog';
import NotificationModel from '@/server/models/Notification';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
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
import type { DashboardDTO, DashboardProjectDTO, DashboardTeamMemberDTO, WorkspaceRole } from '@/types/work';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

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
      projects,
      assignedTasks,
      pendingWorkspaceTasks,
      completedWorkspaceTasks,
      pendingTasksCount,
      completedTasksCount,
      overdueTasksCount,
      upcomingDeadlines,
      allMemberships,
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
        ? ProjectModel.find({
            workspaceId: { $in: memberWorkspaceIds },
            status: { $in: ['planning', 'in_progress', 'on_hold', 'completed'] },
          })
            .sort({ updatedAt: -1 })
            .limit(16)
            .lean()
        : Promise.resolve([]),
      TaskModel.find({
        workspaceId: { $in: memberWorkspaceIds },
        assigneeId: userObjectId,
        status: { $ne: 'completed' },
      })
        .populate('assigneeId', 'name email headline city avatar')
        .sort({ deadline: 1, updatedAt: -1 })
        .limit(12)
        .lean(),
      memberWorkspaceIds.length
        ? TaskModel.find({
            workspaceId: { $in: memberWorkspaceIds },
            status: { $ne: 'completed' },
          })
            .populate('assigneeId', 'name email headline city avatar')
            .sort({ deadline: 1, updatedAt: -1 })
            .limit(16)
            .lean()
        : Promise.resolve([]),
      memberWorkspaceIds.length
        ? TaskModel.find({
            workspaceId: { $in: memberWorkspaceIds },
            status: 'completed',
          })
            .populate('assigneeId', 'name email headline city avatar')
            .sort({ completedAt: -1, updatedAt: -1 })
            .limit(12)
            .lean()
        : Promise.resolve([]),
      memberWorkspaceIds.length
        ? TaskModel.countDocuments({ workspaceId: { $in: memberWorkspaceIds }, status: { $ne: 'completed' } })
        : Promise.resolve(0),
      memberWorkspaceIds.length
        ? TaskModel.countDocuments({ workspaceId: { $in: memberWorkspaceIds }, status: 'completed' })
        : Promise.resolve(0),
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
        ? WorkspaceMembershipModel.find({ workspaceId: { $in: memberWorkspaceIds }, status: 'active' })
            .populate('userId', 'name headline avatar')
            .limit(80)
            .lean()
        : Promise.resolve([]),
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

    const workspaceNameMap = new Map(workspaces.map((ws) => [String(ws._id), ws.name]));

    // Stages & task counts per project for Project Progress & Current Working Stage
    const projectIds = projects.map((p) => p._id);
    const [stages, projectTaskAgg] = projectIds.length
      ? await Promise.all([
          ProjectStageModel.find({ projectId: { $in: projectIds } }).sort({ order: 1 }).lean(),
          TaskModel.aggregate([
            { $match: { projectId: { $in: projectIds } } },
            {
              $group: {
                _id: '$projectId',
                total: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
              },
            },
          ]),
        ])
      : [[], []];

    const stageByProject = new Map<string, string>();
    for (const st of stages) {
      const pid = String(st.projectId);
      if (st.status === 'in_progress') {
        stageByProject.set(pid, st.title);
      } else if (!stageByProject.has(pid) && st.status === 'pending') {
        stageByProject.set(pid, st.title);
      }
    }
    const countsByProject = new Map<string, { total: number; completed: number }>(
      projectTaskAgg.map((row: { _id: Types.ObjectId; total: number; completed: number }) => [
        String(row._id),
        { total: row.total, completed: row.completed },
      ]),
    );

    const currentProjects: DashboardProjectDTO[] = projects.map((p) => {
      const pid = String(p._id);
      const tc = countsByProject.get(pid) ?? { total: 0, completed: 0 };
      const computedProgress =
        tc.total > 0 ? Math.round((tc.completed / tc.total) * 100) : Number(p.progress ?? 0);
      return {
        id: pid,
        workspaceId: String(p.workspaceId),
        workspaceName: workspaceNameMap.get(String(p.workspaceId)) ?? 'Workspace',
        title: p.title,
        category: p.category,
        status: String(p.status) as DashboardProjectDTO['status'],
        priority: String(p.priority) as DashboardProjectDTO['priority'],
        progress: computedProgress,
        currentStage: stageByProject.get(pid),
        taskCount: tc.total,
        completedTaskCount: tc.completed,
        memberCount: Array.isArray(p.memberIds) ? p.memberIds.length : 1,
        deadline: p.deadline ? p.deadline.toISOString() : undefined,
      };
    });

    const teamMap = new Map<string, DashboardTeamMemberDTO>();
    for (const m of allMemberships) {
      const u = m.userId as unknown as { _id?: Types.ObjectId; name?: string; headline?: string; avatar?: string } | null;
      if (!u?._id) continue;
      const uid = String(u._id);
      if (teamMap.has(uid)) continue;
      const wsId = String(m.workspaceId);
      teamMap.set(uid, {
        id: uid,
        name: u.name ?? 'Member',
        headline: u.headline,
        avatar: u.avatar,
        role: String(m.role) as WorkspaceRole,
        workspaceId: wsId,
        workspaceName: workspaceNameMap.get(wsId) ?? 'Workspace',
      });
    }
    const teamMembers = Array.from(teamMap.values());

    const allTaskIds = [...assignedTasks, ...pendingWorkspaceTasks, ...completedWorkspaceTasks, ...upcomingDeadlines].map((t) => t._id);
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

    const mapTask = (t: (typeof assignedTasks)[number]) =>
      taskDTO(t, {
        dependsOn: dependsMap.get(String(t._id)) ?? [],
        blocks: blocksMap.get(String(t._id)) ?? [],
      });

    const ownedWorkspaces = workspaces.filter((ws) => String(ws.ownerId) === auth.userId).length;
    const joinedWorkspaces = workspaces.length - ownedWorkspaces;
    const activeProjectsCount = projects.filter((p) => p.status === 'planning' || p.status === 'in_progress').length;

    const payload: DashboardDTO = {
      stats: {
        totalWorkspaces: workspaces.length,
        ownedWorkspaces,
        joinedWorkspaces,
        pendingInvitations: invitations.length,
        pendingJoinRequests: joinRequests.length,
        activeProjects: activeProjectsCount,
        assignedTasks: assignedTasks.length,
        pendingTasks: pendingTasksCount,
        completedTasks: completedTasksCount,
        overdueTasks: overdueTasksCount,
        teamMembers: teamMembers.length,
        unreadNotifications: unreadNotificationsCount,
      },
      workspaces: workspaces.map((ws) => workspaceDTO(ws, roleByWorkspace.get(String(ws._id)))),
      currentProjects,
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
      assignedTasks: assignedTasks.map(mapTask),
      pendingTasks: pendingWorkspaceTasks.map(mapTask),
      completedTasks: completedWorkspaceTasks.map(mapTask),
      upcomingDeadlines: upcomingDeadlines.map(mapTask),
      teamMembers,
      recentActivity: recentActivity.map((act) => activityDTO(act)),
      recentNotifications: recentNotifications.map((notif) => notificationDTO(notif)),
    };

    return ok(payload);
  });
}
