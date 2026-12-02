import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthContext } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import { CourseEnrollmentModel, CourseModel } from '@/server/models/Course';
import { EventInteractionModel, EventRegistrationModel } from '@/server/models/EventRegistration';
import LearningEventModel from '@/server/models/LearningEvent';
import NotificationModel from '@/server/models/Notification';
import UserFollowModel from '@/server/models/UserFollow';
import UserProfileModel from '@/server/models/UserProfile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await getAuthContext(request);
    await connectToDatabase();

    const sp = request.nextUrl.searchParams;
    const q = (sp.get('q') ?? '').trim().toLowerCase();
    const filter = sp.get('filter') ?? 'all';
    const category = sp.get('category') ?? 'all';
    const sortBy = sp.get('sort') ?? 'recent';
    const dismissedRaw = sp.get('dismissed') ?? '';
    const dismissedIds = new Set(dismissedRaw.split(',').filter(Boolean));

    const userObjId = auth ? new Types.ObjectId(auth.userId) : null;
    const now = new Date();

    const [events, courses] = await Promise.all([
      LearningEventModel.find({ status: { $in: ['published', 'live', 'scheduled'] } })
        .sort(sortBy === 'popular' ? { registrationCount: -1, likeCount: -1 } : { startsAt: 1, createdAt: -1 })
        .limit(60)
        .lean(),
      CourseModel.find({ status: 'published' })
        .sort(
          sortBy === 'popular'
            ? { isFree: -1, enrollmentCount: -1, rating: -1 }
            : { isFree: -1, price: 1, createdAt: -1 }
        )
        .limit(60)
        .lean(),
    ]);

    const [myRegs, myInteractions, myEnrollments, myFollows, myProfile, eventNotifs] = userObjId
      ? await Promise.all([
          EventRegistrationModel.find({ userId: userObjId }).lean(),
          EventInteractionModel.find({ userId: userObjId }).lean(),
          CourseEnrollmentModel.find({ userId: userObjId, paymentStatus: { $in: ['free', 'paid'] } }).lean(),
          UserFollowModel.find({ followerId: userObjId }).select('followingId').lean(),
          UserProfileModel.findOne({ userId: userObjId }).lean(),
          NotificationModel.find({
            userId: userObjId,
            type: {
              $in: [
                'event_registration',
                'event_registration_approved',
                'event_registration_rejected',
                'event_registration_waitlisted',
                'event_published',
                'course_enrolled',
                'course_updated',
              ],
            },
          })
            .sort({ createdAt: -1 })
            .limit(8)
            .lean(),
        ])
      : [[], [], [], [], null, []];

    const regByEvent = new Map(myRegs.map((r) => [String(r.eventId), r.status]));
    const likedSet = new Set(myInteractions.filter((i) => i.kind === 'like').map((i) => String(i.eventId)));
    const savedSet = new Set(myInteractions.filter((i) => i.kind === 'save').map((i) => String(i.eventId)));
    const enrollMap = new Map(myEnrollments.map((e) => [String(e.courseId), e]));
    const followingSet = new Set(myFollows.map((f) => String(f.followingId)));

    const mappedEvents = events.map((ev) => {
      const id = String(ev._id);
      const isOrganizer = Boolean(auth && String(ev.organizer.userId) === auth.userId);
      const regStatus = regByEvent.get(id) ?? null;
      const startMs = new Date(ev.startsAt).getTime();
      const endMs = new Date(ev.endsAt).getTime();
      const canJoinNow =
        isOrganizer ||
        ((ev.status === 'live' || (now.getTime() >= startMs - 5 * 60 * 1000 && now.getTime() <= endMs + 3600000)) &&
          (regStatus === 'approved' || (!ev.registrationRequired && ev.accessType === 'public')));

      return {
        kind: 'event' as const,
        id,
        eventType: ev.eventType,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        topic: ev.topic,
        audienceTag: ev.audienceTag,
        isWorkshop: ev.isWorkshop,
        isFree: ev.isFree,
        price: ev.price,
        coverImage: ev.coverImage,
        language: ev.language,
        organizer: { userId: String(ev.organizer.userId), name: ev.organizer.name, organization: ev.organizer.organization },
        startsAt: ev.startsAt.toISOString(),
        endsAt: ev.endsAt.toISOString(),
        accessType: ev.accessType,
        maxParticipants: ev.maxParticipants,
        status: ev.status,
        viewCount: ev.viewCount,
        likeCount: ev.likeCount,
        commentCount: ev.commentCount,
        registrationCount: ev.registrationCount,
        myRegistrationStatus: regStatus,
        isSaved: savedSet.has(id),
        isLiked: likedSet.has(id),
        isOrganizer,
        canJoinNow,
        isDemo: Boolean(ev.isDemo),
        createdAt: ev.createdAt.toISOString(),
      };
    });

    const mappedCourses = courses.map((c) => {
      const id = String(c._id);
      const enr = enrollMap.get(id);
      return {
        kind: 'course' as const,
        id,
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.level,
        language: c.language,
        estimatedDuration: c.estimatedDuration,
        thumbnailUrl: c.thumbnailUrl,
        isFree: c.isFree,
        price: c.price,
        instructor: { userId: String(c.instructorId), name: c.instructorName, organization: c.organization },
        moduleCount: c.moduleCount,
        lessonCount: c.lessonCount,
        enrollmentCount: c.enrollmentCount,
        rating: c.rating,
        reviewCount: c.reviewCount,
        isEnrolled: Boolean(enr),
        progressPercent: enr?.progressPercent ?? 0,
        isDemo: Boolean(c.isDemo),
        createdAt: c.createdAt.toISOString(),
      };
    });

    // Combined discovery feed
    const combined = [
      ...mappedEvents,
      ...mappedCourses,
    ]
      .filter((item) => {
        if (category !== 'all' && item.category.toLowerCase() !== category.toLowerCase()) return false;
        if (q) {
          const hay = `${item.title} ${item.description} ${item.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (filter === 'live_now') return item.kind === 'event' && item.status === 'live';
        if (filter === 'upcoming') return item.kind === 'event' && new Date(item.startsAt).getTime() > now.getTime();
        if (filter === 'webinars') return item.kind === 'event' && item.eventType === 'webinar';
        if (filter === 'courses') return item.kind === 'course';
        if (filter === 'workshops') return item.kind === 'event' && item.isWorkshop;
        if (filter === 'free') return item.isFree;
        if (filter === 'paid') return !item.isFree;
        if (filter === 'technical') return item.kind === 'event' && item.audienceTag === 'technical';
        if (filter === 'professional') return item.kind === 'event' && item.audienceTag === 'professional';
        if (filter === 'student') return item.kind === 'event' && item.audienceTag === 'student';
        return true;
      })
      .sort((a, b) => {
        if (a.kind === 'course' && b.kind === 'course' && a.isFree !== b.isFree) {
          return a.isFree ? -1 : 1;
        }
        if (sortBy === 'popular') {
          const aScore = a.kind === 'event' ? a.registrationCount + a.likeCount : a.enrollmentCount;
          const bScore = b.kind === 'event' ? b.registrationCount + b.likeCount : b.enrollmentCount;
          return bScore - aScore;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

    // Left sidebar: My Learning (real user counts & lists)
    const hostedEvents = auth
      ? await LearningEventModel.find({ 'organizer.userId': userObjId }).sort({ createdAt: -1 }).lean()
      : [];

    const myLearning = {
      registeredEvents: mappedEvents.filter((e) => e.myRegistrationStatus !== null),
      upcomingEvents: mappedEvents.filter(
        (e) => e.myRegistrationStatus === 'approved' && new Date(e.startsAt).getTime() > now.getTime(),
      ),
      myWebinars: mappedEvents.filter((e) => e.eventType === 'webinar' && e.myRegistrationStatus === 'approved'),
      myCourses: mappedCourses.filter((c) => c.isEnrolled),
      continueLearning: mappedCourses.filter((c) => c.isEnrolled && c.progressPercent < 100),
      pendingRegistrations: mappedEvents.filter((e) => e.myRegistrationStatus === 'pending'),
      acceptedRegistrations: mappedEvents.filter((e) => e.myRegistrationStatus === 'approved'),
      rejectedRegistrations: mappedEvents.filter((e) => e.myRegistrationStatus === 'rejected'),
      waitlistedEvents: mappedEvents.filter((e) => e.myRegistrationStatus === 'waitlisted'),
      savedEvents: mappedEvents.filter((e) => e.isSaved),
      myHostedEvents: hostedEvents.map((ev) => ({
        id: String(ev._id),
        title: ev.title,
        eventType: ev.eventType,
        status: ev.status,
        startsAt: ev.startsAt.toISOString(),
        registrationCount: ev.registrationCount,
      })),
      eventNotifications: eventNotifs.map((n) => ({
        id: String(n._id),
        title: n.title,
        body: n.body,
        href: n.href,
        read: Boolean(n.readAt),
        createdAt: n.createdAt.toISOString(),
      })),
    };

    // Right sidebar: DB-ranked trending + personalized recommendations
    const hostMap = new Map<string, { userId: string; name: string; totalRegs: number; eventCount: number }>();
    for (const ev of mappedEvents) {
      const prev = hostMap.get(ev.organizer.userId) ?? {
        userId: ev.organizer.userId,
        name: ev.organizer.name,
        totalRegs: 0,
        eventCount: 0,
      };
      prev.totalRegs += ev.registrationCount + ev.likeCount;
      prev.eventCount += 1;
      hostMap.set(ev.organizer.userId, prev);
    }

    const trending = {
      mostRegistered: [...mappedEvents].sort((a, b) => b.registrationCount - a.registrationCount).slice(0, 4),
      mostViewed: [...mappedEvents].sort((a, b) => b.viewCount - a.viewCount).slice(0, 4),
      mostLiked: [...mappedEvents].sort((a, b) => b.likeCount - a.likeCount).slice(0, 4),
      mostCommented: [...mappedEvents].sort((a, b) => b.commentCount - a.commentCount).slice(0, 4),
      mostRecognizedHosts: [...hostMap.values()].sort((a, b) => b.totalRegs - a.totalRegs).slice(0, 4),
      trendingCourses: [...mappedCourses].sort((a, b) => b.enrollmentCount - a.enrollmentCount).slice(0, 4),
    };

    const userKeywords = new Set(
      [
        ...(myProfile?.skillsWanted ?? []),
        ...(myProfile?.learningInterests ?? []),
        ...(myProfile?.skillsOffered.map((s) => s.name) ?? []),
      ].map((s) => s.toLowerCase()),
    );

    const recommendedEvents = mappedEvents
      .filter((e) => !dismissedIds.has(e.id) && e.myRegistrationStatus === null && !e.isOrganizer)
      .map((e) => {
        const reasons: string[] = [];
        const hay = `${e.title} ${e.category} ${e.topic}`.toLowerCase();
        for (const kw of userKeywords) {
          if (hay.includes(kw)) {
            reasons.push(`Matches your skill goal: ${kw}`);
            break;
          }
        }
        if (followingSet.has(e.organizer.userId)) reasons.push(`Hosted by ${e.organizer.name} whom you follow`);
        if (reasons.length === 0) reasons.push(`High learner interest (${e.registrationCount} registered)`);
        return { item: e, reason: reasons[0] };
      })
      .slice(0, 3);

    const recommendedCourses = mappedCourses
      .filter((c) => !dismissedIds.has(c.id) && !c.isEnrolled)
      .map((c) => {
        const reasons: string[] = [];
        const hay = `${c.title} ${c.category} ${c.description}`.toLowerCase();
        for (const kw of userKeywords) {
          if (hay.includes(kw)) {
            reasons.push(`Aligned with your interest in ${kw}`);
            break;
          }
        }
        if (followingSet.has(c.instructor.userId)) reasons.push(`Taught by ${c.instructor.name} whom you follow`);
        if (reasons.length === 0) reasons.push(`${c.level} course in ${c.category}`);
        return { item: c, reason: reasons[0] };
      })
      .slice(0, 3);

    return ok({
      myLearning,
      feed: combined,
      trending,
      recommendations: {
        events: recommendedEvents,
        courses: recommendedCourses,
      },
    });
  });
}
