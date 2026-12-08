import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import { CourseEnrollmentModel } from '@/server/models/Course';
import { EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
import SkillExchangeRequestModel from '@/server/models/SkillExchangeRequest';
import SkillSwapModel from '@/server/models/SkillSwap';
import TaskModel from '@/server/models/Task';
import UserFollowModel from '@/server/models/UserFollow';
import UserProfileModel from '@/server/models/UserProfile';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);

    await connectToDatabase();
    void LearningEventModel;
    const userObjId = new Types.ObjectId(auth.userId);
    const now = new Date();

    const [
      profile,
      followersCount,
      followingCount,
      connections,
      enrollments,
      registrations,
      activeSwaps,
      incomingSwapRequests,
      memberships,
      assignedTasks,
      completedTasksCount,
      upcomingDeadlinesCount,
    ] = await Promise.all([
      UserProfileModel.findOne({ userId: userObjId }).lean(),
      UserFollowModel.countDocuments({ followingId: userObjId }),
      UserFollowModel.countDocuments({ followerId: userObjId }),
      ConnectionModel.find({
        $or: [{ requesterId: userObjId }, { recipientId: userObjId }],
      })
        .populate('requesterId', 'name headline avatar')
        .populate('recipientId', 'name headline avatar')
        .lean(),
      CourseEnrollmentModel.find({ userId: userObjId, paymentStatus: { $in: ['free', 'paid'] } })
        .populate('courseId', 'title category level estimatedDuration')
        .sort({ updatedAt: -1 })
        .lean(),
      EventRegistrationModel.find({ userId: userObjId, status: { $in: ['approved', 'pending', 'waitlisted'] } })
        .populate('eventId', 'title category eventType startsAt status')
        .lean(),
      SkillSwapModel.find({ participantIds: userObjId, status: 'active' })
        .populate('participantIds', 'name headline avatar')
        .sort({ updatedAt: -1 })
        .lean(),
      SkillExchangeRequestModel.find({ receiverId: userObjId, status: 'pending' })
        .populate('senderId', 'name headline avatar')
        .sort({ createdAt: -1 })
        .lean(),
      WorkspaceMembershipModel.find({ userId: userObjId, status: 'active' }).select('workspaceId role').lean(),
      TaskModel.find({ assigneeId: userObjId, status: { $ne: 'completed' } })
        .sort({ deadline: 1, updatedAt: -1 })
        .limit(8)
        .lean(),
      TaskModel.countDocuments({ assigneeId: userObjId, status: 'completed' }),
      TaskModel.countDocuments({
        assigneeId: userObjId,
        status: { $ne: 'completed' },
        deadline: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 3600 * 1000) },
      }),
    ]);

    const acceptedConnections: Array<{ id: string; name: string; headline?: string; avatar?: string }> = [];
    let pendingConnectionRequests = 0;

    for (const c of connections) {
      if (c.status === 'accepted') {
        const reqU = c.requesterId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
        const recU = c.recipientId as unknown as { _id: Types.ObjectId; name: string; headline?: string; avatar?: string };
        const other = String(reqU._id) === auth.userId ? recU : reqU;
        acceptedConnections.push({
          id: String(other._id),
          name: other.name,
          headline: other.headline,
          avatar: other.avatar,
        });
      } else if (c.status === 'pending' && String((c.recipientId as unknown as { _id: Types.ObjectId })._id ?? c.recipientId) === auth.userId) {
        pendingConnectionRequests += 1;
      }
    }

    const upcomingSessions = registrations
      .map((r) => {
        const ev = r.eventId as unknown as {
          _id?: Types.ObjectId;
          title?: string;
          category?: string;
          eventType?: string;
          startsAt?: Date;
          status?: string;
        } | null;
        if (!ev?._id || !ev.startsAt) return null;
        return {
          id: String(ev._id),
          title: ev.title ?? 'Session',
          category: ev.category ?? 'General',
          eventType: ev.eventType ?? 'webinar',
          startsAt: new Date(ev.startsAt).toISOString(),
          registrationStatus: r.status,
          isUpcoming: new Date(ev.startsAt).getTime() >= now.getTime(),
        };
      })
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

    const enrolledCourses = enrollments
      .map((e) => {
        const c = e.courseId as unknown as {
          _id?: Types.ObjectId;
          title?: string;
          category?: string;
          level?: string;
          estimatedDuration?: string;
        } | null;
        if (!c?._id) return null;
        return {
          id: String(c._id),
          title: c.title ?? 'Course',
          category: c.category ?? 'General',
          level: c.level ?? 'beginner',
          estimatedDuration: c.estimatedDuration ?? '4h',
          progressPercent: Number(e.progressPercent ?? 0),
          completed: Number(e.progressPercent ?? 0) >= 100 || Boolean(e.certificateIssuedAt),
        };
      })
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    const avgProgress = enrolledCourses.length
      ? Math.round(enrolledCourses.reduce((acc, e) => acc + e.progressPercent, 0) / enrolledCourses.length)
      : 0;

    // Workspace summary items
    const wsIds = memberships.map((m) => m.workspaceId);
    const [workspaces, projects] = wsIds.length
      ? await Promise.all([
          WorkspaceModel.find({ _id: { $in: wsIds }, status: 'active' }).sort({ updatedAt: -1 }).limit(8).lean(),
          ProjectModel.find({ workspaceId: { $in: wsIds }, status: { $in: ['planning', 'in_progress'] } })
            .sort({ updatedAt: -1 })
            .limit(8)
            .lean(),
        ])
      : [[], []];

    const stages = projects.length
      ? await ProjectStageModel.find({ projectId: { $in: projects.map((p) => p._id) }, status: 'in_progress' })
          .select('projectId title')
          .lean()
      : [];
    const stageMap = new Map(stages.map((s) => [String(s.projectId), s.title]));
    const roleMap = new Map(memberships.map((m) => [String(m.workspaceId), String(m.role)]));

    return ok({
      summary: {
        profile: {
          completionScore: profile?.completionScore ?? auth.user.profileStrength ?? 20,
        },
        network: {
          connectionsCount: acceptedConnections.length,
          followersCount,
          followingCount,
          pendingRequestsCount: pendingConnectionRequests,
          acceptedConnections,
        },
        learning: {
          enrolledCoursesCount: enrolledCourses.length,
          completedCoursesCount: enrolledCourses.filter((c) => c.completed).length,
          upcomingWebinarsCount: upcomingSessions.filter((s) => s.isUpcoming).length,
          averageProgress: avgProgress,
          enrolledCourses,
          upcomingSessions: upcomingSessions.slice(0, 8),
        },
        skills: {
          skillsOfferedCount: profile?.skillsOffered?.length ?? 0,
          skillsWantedCount: profile?.skillsWanted?.length ?? 0,
          activeSwapsCount: activeSwaps.length,
          pendingSwapRequestsCount: incomingSwapRequests.length,
          exchangeEnabled: Boolean(profile?.exchangeEnabled ?? profile?.isExchangeReady),
          isExchangeReady: Boolean(profile?.isExchangeReady),
          skillsOffered: (profile?.skillsOffered ?? []).map((s) => ({ name: s.name, proficiency: s.proficiency })),
          skillsWanted: profile?.skillsWanted ?? [],
          activeSwaps: activeSwaps.map((s) => {
            const participants = (s.participantIds as unknown as Array<{ _id: Types.ObjectId; name: string; headline?: string }>) ?? [];
            const partner = participants.find((p) => String(p._id) !== auth.userId) ?? participants[0];
            const isInitiator = String(s.initiatorId) === auth.userId;
            return {
              id: String(s._id),
              partner: { id: String(partner?._id ?? ''), name: partner?.name ?? 'Partner', headline: partner?.headline },
              myTeachSkill: isInitiator ? s.initiatorTeaches : s.partnerTeaches,
              myLearnSkill: isInitiator ? s.partnerTeaches : s.initiatorTeaches,
              format: s.format,
            };
          }),
          incomingRequests: incomingSwapRequests.map((r) => {
            const sender = r.senderId as unknown as { _id: Types.ObjectId; name: string; headline?: string } | null;
            return {
              id: String(r._id),
              sender: { id: String(sender?._id ?? r.senderId), name: sender?.name ?? 'User', headline: sender?.headline },
              teachSkill: r.teachSkill,
              learnSkill: r.learnSkill,
              proposedAvailability: r.proposedAvailability,
            };
          }),
        },
        workspace: {
          activeWorkspacesCount: workspaces.length,
          activeProjectsCount: projects.length,
          assignedTasksCount: assignedTasks.length,
          completedTasksCount,
          upcomingDeadlinesCount,
          workspaces: workspaces.map((ws) => ({
            id: String(ws._id),
            identifier: ws.identifier,
            name: ws.name,
            role: roleMap.get(String(ws._id)) ?? 'member',
            memberCount: ws.memberCount,
            projectCount: ws.projectCount,
          })),
          projects: projects.map((p) => ({
            id: String(p._id),
            workspaceId: String(p.workspaceId),
            title: p.title,
            status: p.status,
            priority: p.priority,
            progress: Number(p.progress ?? 0),
            currentStage: stageMap.get(String(p._id)),
            deadline: p.deadline ? p.deadline.toISOString() : undefined,
          })),
          assignedTasks: assignedTasks.map((t) => ({
            id: String(t._id),
            workspaceId: String(t.workspaceId),
            title: t.title,
            status: t.status,
            priority: t.priority,
            deadline: t.deadline ? t.deadline.toISOString() : undefined,
          })),
        },
      },
    });
  });
}
