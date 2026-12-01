import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { getAuthContext, requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import {
  CourseEnrollmentModel, CourseLessonModel, CourseModel, CourseModuleModel, CourseReviewModel,
} from '@/server/models/Course';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ courseId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { courseId } = await params;
    const auth = await getAuthContext(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(courseId)) throw errors.notFound('Course');

    const course = await CourseModel.findById(courseId).lean();
    if (!course) throw errors.notFound('Course');

    const isInstructor = Boolean(auth && String(course.instructorId) === auth.userId);
    if (course.status === 'draft' && !isInstructor) {
      throw errors.notFound('Course');
    }

    const [modules, lessons, enrollment, reviews] = await Promise.all([
      CourseModuleModel.find({ courseId: course._id }).sort({ order: 1 }).lean(),
      CourseLessonModel.find(
        isInstructor ? { courseId: course._id } : { courseId: course._id, published: true },
      )
        .sort({ order: 1 })
        .lean(),
      auth
        ? CourseEnrollmentModel.findOne({
            courseId: course._id,
            userId: new Types.ObjectId(auth.userId),
            paymentStatus: { $in: ['free', 'paid'] },
          }).lean()
        : null,
      CourseReviewModel.find({ courseId: course._id })
        .populate('userId', 'name headline')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const completedSet = new Set((enrollment?.completedLessonIds ?? []).map(String));
    const canAccessAll = isInstructor || Boolean(enrollment);

    return ok({
      course: {
        ...course,
        id: String(course._id),
        instructor: { userId: String(course.instructorId), name: course.instructorName, organization: course.organization },
        isInstructor,
        isEnrolled: Boolean(enrollment),
        progressPercent: enrollment?.progressPercent ?? 0,
        certificateIssuedAt: enrollment?.certificateIssuedAt?.toISOString() ?? null,
        lastLessonId: enrollment?.lastLessonId ? String(enrollment.lastLessonId) : null,
        createdAt: course.createdAt.toISOString(),
      },
      modules: modules.map((m) => ({
        id: String(m._id),
        title: m.title,
        description: m.description,
        order: m.order,
        lessons: lessons
          .filter((l) => String(l.moduleId) === String(m._id))
          .map((l) => ({
            id: String(l._id),
            title: l.title,
            lessonType: l.lessonType,
            content: canAccessAll || l.isFreePreview ? l.content : 'Enroll in this course to unlock this lesson.',
            resourceUrl: canAccessAll || l.isFreePreview ? l.resourceUrl : undefined,
            durationMinutes: l.durationMinutes,
            order: l.order,
            isFreePreview: l.isFreePreview,
            published: l.published,
            completed: completedSet.has(String(l._id)),
            locked: !canAccessAll && !l.isFreePreview,
          })),
      })),
      reviews: reviews.map((r) => {
        const u = r.userId as unknown as { _id?: Types.ObjectId; name?: string } | null;
        return {
          id: String(r._id),
          rating: r.rating,
          comment: r.comment,
          userName: u?.name ?? 'Student',
          createdAt: r.createdAt.toISOString(),
        };
      }),
    });
  });
}

const addModuleOrLessonSchema = z.object({
  kind: z.enum(['module', 'lesson', 'toggle_lesson']),
  title: z.string().trim().min(2).optional(),
  moduleId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  lessonId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  lessonType: z.enum(['video', 'text', 'pdf', 'assignment', 'quiz', 'practice', 'link']).optional(),
  content: z.string().optional(),
  resourceUrl: z.string().optional(),
  durationMinutes: z.number().int().min(1).optional(),
  isFreePreview: z.boolean().optional(),
  published: z.boolean().optional(),
});

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { courseId } = await params;
    const auth = await requireUser(request);
    await connectToDatabase();
    if (!Types.ObjectId.isValid(courseId)) throw errors.notFound('Course');

    const course = await CourseModel.findById(courseId);
    if (!course) throw errors.notFound('Course');
    if (String(course.instructorId) !== auth.userId) {
      throw errors.forbidden('Only the course instructor can edit curriculum.');
    }

    const body = await parseJson(request, addModuleOrLessonSchema);
    if (body.kind === 'module') {
      if (!body.title) throw errors.badRequest('Module title is required.');
      const count = await CourseModuleModel.countDocuments({ courseId: course._id });
      const mod = await CourseModuleModel.create({ courseId: course._id, title: body.title, order: count });
      course.moduleCount = count + 1;
      await course.save();
      return ok({ id: String(mod._id), title: mod.title }, undefined, 201);
    }

    if (body.kind === 'toggle_lesson' && body.lessonId) {
      const lesson = await CourseLessonModel.findOne({ _id: new Types.ObjectId(body.lessonId), courseId: course._id });
      if (!lesson) throw errors.notFound('Lesson');
      lesson.published = body.published ?? !lesson.published;
      await lesson.save();
      return ok({ id: String(lesson._id), published: lesson.published });
    }

    if (!body.title || !body.moduleId) {
      throw errors.badRequest('Module and lesson title are required.');
    }
    const lessonCount = await CourseLessonModel.countDocuments({ courseId: course._id });
    const lesson = await CourseLessonModel.create({
      courseId: course._id,
      moduleId: new Types.ObjectId(body.moduleId),
      title: body.title,
      lessonType: body.lessonType ?? 'video',
      content: body.content ?? '',
      resourceUrl: body.resourceUrl,
      durationMinutes: body.durationMinutes ?? 10,
      order: lessonCount,
      isFreePreview: body.isFreePreview ?? false,
      published: true,
    });
    course.lessonCount = lessonCount + 1;
    await course.save();
    return ok({ id: String(lesson._id), title: lesson.title }, undefined, 201);
  });
}
