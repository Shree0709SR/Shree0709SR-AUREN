import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { ApiError, errors, handleRoute, ok } from '@/server/http';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { CourseEnrollmentModel, CourseModel } from '@/server/models/Course';
import { notifyUsers } from '@/server/services';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ courseId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { courseId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(courseId)) throw errors.notFound('Course');

    const course = await CourseModel.findById(courseId);
    if (!course || course.status !== 'published') throw errors.notFound('Course');

    const userObjId = new Types.ObjectId(auth.userId);
    const existing = await CourseEnrollmentModel.findOne({ courseId: course._id, userId: userObjId });
    if (existing && (existing.paymentStatus === 'free' || existing.paymentStatus === 'paid')) {
      return ok({ enrolled: true, enrollmentId: String(existing._id) });
    }

    if (course.enrollmentLimit && course.enrollmentCount >= course.enrollmentLimit) {
      throw errors.conflict('Course enrollment limit has been reached.');
    }

    if (course.isFree || course.price <= 0) {
      const enr = await CourseEnrollmentModel.findOneAndUpdate(
        { courseId: course._id, userId: userObjId },
        { $set: { paymentStatus: 'free', amountPaid: 0 } },
        { upsert: true, new: true },
      );
      course.enrollmentCount = await CourseEnrollmentModel.countDocuments({
        courseId: course._id,
        paymentStatus: { $in: ['free', 'paid'] },
      });
      await course.save();

      await notifyUsers([auth.userId], {
        type: 'course_enrolled',
        title: `Enrolled in ${course.title}`,
        body: 'Start learning your first lesson now.',
        href: `/learn/courses/${courseId}`,
      });

      return ok({ enrolled: true, enrollmentId: String(enr._id) }, undefined, 201);
    }

    // Paid course: require Stripe test/live secret key; NEVER simulate payment.
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      throw new ApiError(
        503,
        'PAYMENT_NOT_CONFIGURED',
        'Paid course checkout requires STRIPE_SECRET_KEY (test mode) in .env.local.',
      );
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const form = new URLSearchParams({
      mode: 'payment',
      success_url: `${appUrl}/learn/courses/${courseId}?checkout_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/learn/courses/${courseId}?payment=cancelled`,
      'line_items[0][price_data][currency]': 'inr',
      'line_items[0][price_data][product_data][name]': course.title,
      'line_items[0][price_data][unit_amount]': String(Math.round(course.price * 100)),
      'line_items[0][quantity]': '1',
      'metadata[courseId]': courseId,
      'metadata[userId]': auth.userId,
    });

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const stripeData = (await stripeRes.json()) as { id?: string; url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !stripeData.id || !stripeData.url) {
      throw new ApiError(502, 'PAYMENT_PROVIDER_ERROR', stripeData.error?.message ?? 'Stripe checkout failed.');
    }

    await CourseEnrollmentModel.findOneAndUpdate(
      { courseId: course._id, userId: userObjId },
      {
        $set: {
          paymentStatus: 'pending',
          paymentProvider: 'stripe',
          paymentSessionId: stripeData.id,
          amountPaid: 0,
        },
      },
      { upsert: true },
    );

    return ok({ enrolled: false, checkoutUrl: stripeData.url, sessionId: stripeData.id });
  });
}
