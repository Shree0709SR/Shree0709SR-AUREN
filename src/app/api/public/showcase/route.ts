import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import { CourseModel } from '@/server/models/Course';
import LearningEventModel from '@/server/models/LearningEvent';
import PostModel from '@/server/models/Post';
import UserModel from '@/server/models/User';
import UserProfileModel from '@/server/models/UserProfile';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleRoute(async () => {
    await connectToDatabase();

    // Only expose admin/moderator-featured public events — never private/restricted or attendee/meeting secrets
    const [featuredEvents, featuredCourses, publicPosts, verifiedUsers, profiles] = await Promise.all([
      LearningEventModel.find({
        isFeatured: true,
        accessType: 'public',
        status: { $in: ['published', 'live', 'scheduled'] },
      })
        .select('title description category topic eventType isWorkshop isFree price coverImage organizer.name organizer.organization startsAt registrationCount isDemo')
        .sort({ registrationCount: -1, startsAt: 1 })
        .limit(6)
        .lean(),
      CourseModel.find({
        isFeatured: true,
        status: 'published',
      })
        .select('title description category level estimatedDuration thumbnailUrl isFree price instructorId instructorName organization enrollmentCount rating isDemo')
        .sort({ isFree: -1, enrollmentCount: -1 })
        .limit(6)
        .lean(),
      PostModel.find({ visibility: 'public' })
        .populate('authorId', 'name headline avatar isVerified isDemo')
        .sort({ likeCount: -1, createdAt: -1 })
        .limit(4)
        .lean(),
      UserModel.find({ isVerified: true })
        .select('name headline city avatar isVerified isDemo')
        .sort({ profileStrength: -1, swapCredits: -1 })
        .limit(6)
        .lean(),
      UserProfileModel.find({ exchangeEnabled: true, isExchangeReady: true })
        .select('userId headline skillsOffered skillsWanted preferredMethod')
        .limit(6)
        .lean(),
    ]);

    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    return ok({
      featuredEvents: featuredEvents.map((e) => ({
        id: String(e._id),
        title: e.title,
        description: e.description,
        category: e.category,
        topic: e.topic,
        eventType: e.eventType,
        isWorkshop: Boolean(e.isWorkshop),
        isFree: e.isFree,
        price: e.price,
        coverImage: e.coverImage,
        organizerName: e.organizer?.name || 'Growly Host',
        organization: e.organizer?.organization,
        startsAt: e.startsAt.toISOString(),
        registrationCount: e.registrationCount,
        isDemo: Boolean(e.isDemo),
      })),
      featuredCourses: featuredCourses.map((c) => ({
        id: String(c._id),
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.level,
        estimatedDuration: c.estimatedDuration,
        thumbnailUrl: c.thumbnailUrl,
        isFree: c.isFree,
        price: c.price,
        instructorId: String(c.instructorId),
        instructorName: c.instructorName,
        organization: c.organization,
        enrollmentCount: c.enrollmentCount,
        rating: c.rating,
        isDemo: Boolean(c.isDemo),
      })),
      publicPosts: publicPosts.map((p) => {
        const a = p.authorId as unknown as {
          _id?: unknown;
          name?: string;
          headline?: string;
          avatar?: string;
          isVerified?: boolean;
          isDemo?: boolean;
        } | null;
        return {
          id: String(p._id),
          author: {
            id: a?._id ? String(a._id) : '',
            name: a?.name || 'Growly Member',
            headline: a?.headline,
            avatar: a?.avatar,
            isVerified: Boolean(a?.isVerified),
            isDemo: Boolean(a?.isDemo),
          },
          content: p.content,
          category: p.category,
          likeCount: p.likeCount,
          commentCount: p.commentCount,
          isDemo: Boolean(p.isDemo),
          createdAt: p.createdAt.toISOString(),
        };
      }),
      featuredProfessionals: verifiedUsers.map((u) => {
        const prof = profileMap.get(String(u._id));
        return {
          id: String(u._id),
          name: u.name,
          headline: prof?.headline || u.headline || 'Growly Professional',
          city: u.city,
          avatar: u.avatar,
          skillsOffered: (prof?.skillsOffered ?? []).slice(0, 3).map((s) => s.name),
          isDemo: Boolean(u.isDemo),
        };
      }),
    });
  });
}
