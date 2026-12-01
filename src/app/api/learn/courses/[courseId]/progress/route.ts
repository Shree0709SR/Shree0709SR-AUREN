import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import {
  CourseEnrollmentModel, CourseLessonModel, CourseModel, CourseReviewModel,
} from '@/server/models/Course';
import { notifyUsers } from '@/server/services';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ courseId: string }> };

const actionSchema = z.object({
  action: z.enum(['verify_payment', 'complete_lesson', 'review']),
  sessionId: z.string().optional(),
  lessonId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().trim().max(2000).optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { courseId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(courseId)) throw errors.notFound('Course');

    const course = await CourseModel.findById(courseId);
    if (!course) throw errors.notFound('Course');

    const body = await parseJson(request, actionSchema);
    const userObjId = new Types.ObjectId(auth.userId);

    if (body.action === 'verify_payment') {
      const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
      if (!stripeKey || !body.sessionId) {
        throw new ApiError(400, 'BAD_REQUEST', 'Missing Stripe configuration or checkout session ID.');
      }
      const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(body.sessionId)}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const session = (await res.json()) as {
        payment_status?: string;
        amount_total?: number;
        metadata?: { courseId?: string; userId?: string };
      };
      if (!res.ok || session.payment_status !== 'paid' || session.metadata?.courseId !== courseId || session.metadata?.userId !== auth.userId) {
        throw errors.badRequest('Payment could not be verified as paid.');
      }

      await CourseEnrollmentModel.findOneAndUpdate(
        { courseId: course._id, userId: userObjId },
        {
          $set: {
            paymentStatus: 'paid',
            paymentProvider: 'stripe',
            paymentSessionId: body.sessionId,
            amountPaid: (session.amount_total ?? 0) / 100,
          },
        },
        { upsert: true },
      );

      course.enrollmentCount = await CourseEnrollmentModel.countDocuments({
        courseId: course._id,
        paymentStatus: { $in: ['free', 'paid'] },
      });
      await course.save();

      await notifyUsers([auth.userId], {
        type: 'course_enrolled',
        title: `Payment verified: ${course.title}`,
        body: 'Your course access is now unlocked.',
        href: `/learn/courses/${courseId}`,
      });

      return ok({ verified: true, enrolled: true });
    }

    const enrollment = await CourseEnrollmentModel.findOne({
      courseId: course._id,
      userId: userObjId,
      paymentStatus: { $in: ['free', 'paid'] },
    });
    if (!enrollment) {
      throw errors.forbidden('Enroll in this course before tracking progress or reviewing.');
    }

    if (body.action === 'complete_lesson' && body.lessonId) {
      const lessonObjId = new Types.ObjectId(body.lessonId);
      if (!enrollment.completedLessonIds.some((id) => String(id) === body.lessonId)) {
        enrollment.completedLessonIds.push(lessonObjId);
      }
      enrollment.lastLessonId = lessonObjId;
      const totalLessons = await CourseLessonModel.countDocuments({ courseId: course._id, published: true });
      enrollment.progressPercent = totalLessons === 0 ? 100 : Math.min(100, Math.round((enrollment.completedLessonIds.length / totalLessons) * 100));
      if (enrollment.progressPercent === 100 && course.certificateEnabled && !enrollment.certificateIssuedAt) {
        enrollment.certificateIssuedAt = new Date();
      }
      await enrollment.save();
      return ok({
        progressPercent: enrollment.progressPercent,
        certificateIssuedAt: enrollment.certificateIssuedAt?.toISOString() ?? null,
      });
    }

    if (body.action === 'review' && body.rating) {
      await CourseReviewModel.findOneAndUpdate(
        { courseId: course._id, userId: userObjId },
        { $set: { rating: body.rating, comment: body.comment ?? '' } },
        { upsert: true },
      );
      const allReviews = await CourseReviewModel.find({ courseId: course._id }).select('rating').lean();
      course.reviewCount = allReviews.length;
      course.rating = allReviews.length
        ? Number((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(2))
        : 0;
      await course.save();
      return ok({ rating: course.rating, reviewCount: course.reviewCount });
    }

    throw errors.badRequest('Invalid course action.');
  });
}
