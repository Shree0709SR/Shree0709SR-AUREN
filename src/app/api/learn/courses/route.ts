import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import { CourseLessonModel, CourseModel, CourseModuleModel } from '@/server/models/Course';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

const createCourseSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(8000),
  category: z.string().trim().min(2).max(80),
  level: z.enum(['beginner', 'intermediate', 'expert']).default('beginner'),
  language: z.string().trim().default('English'),
  estimatedDuration: z.string().trim().default('4 hours'),
  thumbnailUrl: z.string().trim().max(500).optional(),
  trailerUrl: z.string().trim().max(500).optional(),
  objectives: z.array(z.string().trim()).default([]),
  prerequisites: z.array(z.string().trim()).default([]),
  isFree: z.boolean().default(true),
  price: z.number().min(0).default(0),
  refundPolicy: z.string().trim().optional(),
  certificateEnabled: z.boolean().default(true),
  enrollmentLimit: z.number().int().min(1).optional(),
  accessDurationDays: z.number().int().min(1).optional(),
  organization: z.string().trim().optional(),
  status: z.enum(['draft', 'published']).default('published'),
  initialModuleTitle: z.string().trim().optional(),
  initialLessonTitle: z.string().trim().optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    await requireUser(request);
    await connectToDatabase();
    const courses = await CourseModel.find({ status: 'published' }).sort({ createdAt: -1 }).limit(50).lean();
    return ok({
      items: courses.map((c) => ({
        ...c,
        id: String(c._id),
        instructor: { userId: String(c.instructorId), name: c.instructorName, organization: c.organization },
        createdAt: c.createdAt.toISOString(),
      })),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, createCourseSchema);
    await connectToDatabase();

    const course = await CourseModel.create({
      title: body.title,
      description: body.description,
      category: body.category,
      level: body.level,
      language: body.language,
      estimatedDuration: body.estimatedDuration,
      thumbnailUrl: body.thumbnailUrl,
      trailerUrl: body.trailerUrl,
      objectives: body.objectives,
      prerequisites: body.prerequisites,
      isFree: body.isFree,
      price: body.isFree ? 0 : body.price,
      refundPolicy: body.refundPolicy,
      certificateEnabled: body.certificateEnabled,
      enrollmentLimit: body.enrollmentLimit,
      accessDurationDays: body.accessDurationDays,
      instructorId: new Types.ObjectId(auth.userId),
      instructorName: auth.user.name,
      organization: body.organization,
      status: body.status,
    });

    if (body.initialModuleTitle) {
      const mod = await CourseModuleModel.create({
        courseId: course._id,
        title: body.initialModuleTitle,
        order: 0,
      });
      course.moduleCount = 1;
      if (body.initialLessonTitle) {
        await CourseLessonModel.create({
          courseId: course._id,
          moduleId: mod._id,
          title: body.initialLessonTitle,
          lessonType: 'video',
          content: 'Lesson overview and walkthrough.',
          durationMinutes: 15,
          order: 0,
          isFreePreview: true,
          published: true,
        });
        course.lessonCount = 1;
      }
      await course.save();
    }

    return ok({ id: String(course._id), title: course.title, status: course.status }, undefined, 201);
  });
}
