import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { z } from 'zod';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import UserProfileModel, { type IAvailabilitySlot, type ISkillOffered } from '@/server/models/UserProfile';
import { parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

function computeCompletion(p: {
  displayName?: string;
  headline?: string;
  about?: string;
  education?: string;
  currentRole?: string;
  city?: string;
  skillsOffered?: ISkillOffered[];
  skillsWanted?: string[];
  experience?: string;
  learningInterests?: string[];
  availability?: IAvailabilitySlot[];
  languages?: string[];
  portfolioLinks?: string[];
  sessionPreferences?: string;
}) {
  const checks = [
    Boolean(p.displayName && p.displayName.trim().length >= 2),
    Boolean(p.headline && p.headline.trim().length >= 5),
    Boolean(p.about && p.about.trim().length >= 20),
    Boolean(p.currentRole && p.currentRole.trim().length >= 2),
    Boolean(p.education && p.education.trim().length >= 2),
    Boolean(p.skillsOffered && p.skillsOffered.length >= 1),
    Boolean(p.skillsWanted && p.skillsWanted.length >= 1),
    Boolean(p.availability && p.availability.length >= 1),
    Boolean(p.languages && p.languages.length >= 1),
    Boolean(p.learningInterests && p.learningInterests.length >= 1),
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const isExchangeReady =
    Boolean(p.displayName?.trim()) &&
    Boolean(p.headline?.trim()) &&
    Boolean(p.about?.trim()) &&
    Boolean(p.currentRole?.trim()) &&
    (p.skillsOffered?.length ?? 0) >= 1 &&
    (p.skillsWanted?.length ?? 0) >= 1 &&
    (p.availability?.length ?? 0) >= 1 &&
    (p.languages?.length ?? 0) >= 1;
  return { score, isExchangeReady };
}

const profileSchema = z.object({
  displayName: z.string().trim().max(120).default(''),
  avatar: z.string().trim().max(500).optional(),
  headline: z.string().trim().max(240).default(''),
  about: z.string().trim().max(4000).default(''),
  education: z.string().trim().max(400).default(''),
  currentRole: z.string().trim().max(200).default(''),
  city: z.string().trim().max(100).default(''),
  skillsOffered: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    proficiency: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).default('intermediate'),
    years: z.number().min(0).max(60).optional(),
  })).default([]),
  skillsWanted: z.array(z.string().trim().min(1).max(80)).default([]),
  experience: z.string().trim().max(2000).default(''),
  learningInterests: z.array(z.string().trim().min(1).max(80)).default([]),
  availability: z.array(z.object({
    day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    startTime: z.string().trim(),
    endTime: z.string().trim(),
  })).default([]),
  preferredMethod: z.enum(['video', 'chat', 'hybrid']).default('video'),
  languages: z.array(z.string().trim().min(1).max(40)).default([]),
  portfolioLinks: z.array(z.string().trim().max(400)).default([]),
  sessionPreferences: z.string().trim().max(500).default(''),
  exchangeEnabled: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();
    const userObjId = new Types.ObjectId(auth.userId);
    const profile = await UserProfileModel.findOne({ userId: userObjId }).lean();
    if (!profile) {
      return ok({
        profile: {
          userId: auth.userId,
          displayName: auth.user.name,
          headline: auth.user.headline ?? '',
          about: '',
          education: '',
          currentRole: '',
          city: auth.user.city ?? '',
          skillsOffered: [],
          skillsWanted: [],
          experience: '',
          learningInterests: [],
          availability: [],
          preferredMethod: 'video',
          languages: ['English'],
          portfolioLinks: [],
          sessionPreferences: '',
          completionScore: 10,
          exchangeEnabled: false,
          isExchangeReady: false,
        },
      });
    }
    return ok({
      profile: {
        ...profile,
        exchangeEnabled: Boolean(profile.exchangeEnabled ?? profile.isExchangeReady),
        id: String(profile._id),
        userId: String(profile.userId),
      },
    });
  });
}

export async function PUT(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, profileSchema);
    await connectToDatabase();

    const { score, isExchangeReady } = computeCompletion(body);
    const exchangeEnabled = body.exchangeEnabled !== undefined ? body.exchangeEnabled && isExchangeReady : isExchangeReady;
    const userObjId = new Types.ObjectId(auth.userId);

    const updated = await UserProfileModel.findOneAndUpdate(
      { userId: userObjId },
      {
        $set: {
          ...body,
          completionScore: score,
          exchangeEnabled,
          isExchangeReady,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).lean();

    await UserModel.updateOne(
      { _id: userObjId },
      {
        $set: {
          name: body.displayName || auth.user.name,
          headline: body.headline,
          city: body.city,
          profileStrength: score,
        },
      },
    );

    return ok({
      profile: {
        ...updated,
        id: String(updated!._id),
        userId: String(updated!.userId),
      },
    });
  });
}
