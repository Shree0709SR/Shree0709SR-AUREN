import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import ConnectionModel from '@/server/models/Connection';
import { CourseEnrollmentModel } from '@/server/models/Course';
import { EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import SkillExchangeRequestModel from '@/server/models/SkillExchangeRequest';
import SkillSwapModel from '@/server/models/SkillSwap';
import TaskModel from '@/server/models/Task';
import UserFollowModel from '@/server/models/UserFollow';
import UserProfileModel from '@/server/models/UserProfile';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    if (!auth) {
      return ok({ summary: null });
    }

    await connectToDatabase();
    const userObjId = new Types.ObjectId(auth.userId);
    const now = new Date();

    const [
      profile,
      followersCount,
      followingCount,
      connections,
      enrollments,
      registrations,
      activeSwapsCount,
      pendingSwapRequestsCount,
      memberships,
      assignedTasksCount,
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
        .select('progressPercent')
        .lean(),
      EventRegistrationModel.find({ userId: userObjId, status: { $in: ['approved', 'pending'] } })
        .select('eventId')
        .lean(),
      SkillSwapModel.countDocuments({ participantIds: userObjId, status: 'active' }),
      SkillExchangeRequestModel.countDocuments({ receiverId: userObjId, status: 'pending' }),
      WorkspaceMembershipModel.find({ userId: userObjId, status: 'active' }).select('workspaceId').lean(),
      TaskModel.countDocuments({ assigneeId: userObjId, status: { $ne: 'completed' } }),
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

    const regEventIds = registrations.map((r) => r.eventId);
    const upcomingWebinarsCount = regEventIds.length
      ? await LearningEventModel.countDocuments({
          _id: { $in: regEventIds },
          startsAt: { $gte: now },
        })
      : 0;

    const avgProgress = enrollments.length
      ? Math.round(enrollments.reduce((acc, e) => acc + (e.progressPercent || 0), 0) / enrollments.length)
      : 0;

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
          enrolledCoursesCount: enrollments.length,
          upcomingWebinarsCount,
          averageProgress: avgProgress,
        },
        skills: {
          skillsOfferedCount: profile?.skillsOffered?.length ?? 0,
          skillsWantedCount: profile?.skillsWanted?.length ?? 0,
          activeSwapsCount,
          pendingSwapRequestsCount,
          exchangeEnabled: Boolean(profile?.exchangeEnabled ?? profile?.isExchangeReady),
          isExchangeReady: Boolean(profile?.isExchangeReady),
        },
        workspace: {
          activeWorkspacesCount: memberships.length,
          assignedTasksCount,
          upcomingDeadlinesCount,
        },
      },
    });
  });
}
