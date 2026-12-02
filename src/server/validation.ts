import { z } from 'zod';
import { ApiError } from '@/server/http';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const userRole = z.enum(['personal', 'educator', 'company_admin', 'advertiser']);
const assignableRole = z.enum(['admin', 'project_manager', 'member', 'viewer']);
const workspaceCategory = z.enum(['project', 'learning', 'business', 'community', 'other']);
const workspacePurpose = z.enum([
  'client-work', 'internal-team', 'learning-group', 'community', 'other',
]);
const visibility = z.enum(['private', 'public']);
const priority = z.enum(['low', 'medium', 'high', 'urgent']);
const projectStatus = z.enum(['planning', 'in_progress', 'on_hold', 'completed', 'cancelled']);
const taskStatus = z.enum(['todo', 'in_progress', 'under_review', 'completed', 'blocked']);
const stageStatus = z.enum(['pending', 'in_progress', 'completed']);

const isoDate = z.coerce.date();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  countryCode: z.enum(['IN', 'US', 'GB', 'AE', 'SG', 'AU']).default('IN'),
  phone: z.string().trim().max(24).optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  role: userRole.default('personal'),
  intent: z.string().trim().max(120).optional(),
  onboardingComplete: z.boolean().optional(),
});

export const verifyContactSendSchema = z.object({
  channel: z.enum(['email', 'sms']),
});

export const verifyContactConfirmSchema = z.object({
  channel: z.enum(['email', 'sms']),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
});

export const otpSendSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your registered email or mobile number.').max(160),
});

export const otpVerifySchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your registered email or mobile number.').max(160),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Invalid reset token.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export const demoLoginSchema = z.object({
  role: userRole,
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  headline: z.string().trim().max(240).optional(),
  city: z.string().trim().max(100).optional(),
  phone: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/).optional().or(z.literal('')),
  avatar: z.string().trim().max(500).optional(),
  intent: z.string().trim().max(120).optional(),
  onboardingComplete: z.boolean().optional(),
});

export const workspaceCreateSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name is too short.').max(120),
  description: z.string().trim().max(2000).default(''),
  category: workspaceCategory,
  purpose: workspacePurpose,
  visibility: visibility.default('private'),
  logoUrl: z.string().trim().max(500).optional(),
});

export const workspaceUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name is too short.').max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  category: workspaceCategory.optional(),
  purpose: workspacePurpose.optional(),
  visibility: visibility.optional(),
  logoUrl: z.string().trim().max(500).optional(),
  status: z.enum(['active', 'archived']).optional(),
});

export const workspaceArchiveSchema = z.object({
  action: z.enum(['archive', 'restore']).default('archive'),
});

export const memberRoleSchema = z.object({ role: assignableRole });

export const transferOwnershipSchema = z.object({
  targetMemberId: objectId,
});

export const invitationCreateSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').optional(),
  userId: objectId.optional(),
  role: assignableRole,
  message: z.string().trim().max(1000).optional(),
  expiresInDays: z.number().int().min(1).max(30).default(7),
}).refine((val) => Boolean(val.email || val.userId), {
  message: 'Select a user or enter a valid email address.',
});

export const invitationActionSchema = z.object({
  token: z.string().min(10, 'Invalid invitation token.').optional(),
});

export const joinRequestSchema = z.object({
  message: z.string().trim().max(1000).optional(),
});

export const joinRequestReviewSchema = z.object({
  action: z.enum(['approve', 'reject']),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(2, 'Project title is too short.').max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.string().trim().max(80).default('general'),
  startDate: isoDate.optional(),
  deadline: isoDate.optional(),
  priority: priority.default('medium'),
  status: projectStatus.default('planning'),
  managerId: objectId.optional(),
  memberIds: z.array(objectId).max(100).default([]),
});

export const projectUpdateSchema = z.object({
  title: z.string().trim().min(2, 'Project title is too short.').max(160).optional(),
  description: z.string().trim().max(4000).optional(),
  category: z.string().trim().max(80).optional(),
  startDate: isoDate.optional(),
  deadline: isoDate.optional(),
  priority: priority.optional(),
  status: projectStatus.optional(),
  managerId: objectId.optional(),
  memberIds: z.array(objectId).max(100).optional(),
});

export const stageCreateSchema = z.object({
  title: z.string().trim().min(2, 'Milestone title is too short.').max(160),
  description: z.string().trim().max(2000).default(''),
  deadline: isoDate.optional(),
  assigneeId: objectId.optional(),
  status: stageStatus.default('pending'),
});

export const stageUpdateSchema = z.object({
  title: z.string().trim().min(2, 'Milestone title is too short.').max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  deadline: isoDate.optional(),
  assigneeId: objectId.optional(),
  status: stageStatus.optional(),
});

export const stageReorderSchema = z.object({
  stages: z.array(z.object({ id: objectId, order: z.number().int().min(0) })).min(1),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(2, 'Task title is too short.').max(160),
  description: z.string().trim().max(4000).default(''),
  status: taskStatus.default('todo'),
  priority: priority.default('medium'),
  deadline: isoDate.optional(),
  assigneeId: objectId.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  dependsOn: z.array(objectId).max(50).default([]),
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(2, 'Task title is too short.').max(160).optional(),
  description: z.string().trim().max(4000).optional(),
  status: taskStatus.optional(),
  priority: priority.optional(),
  deadline: isoDate.optional(),
  assigneeId: objectId.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  dependsOn: z.array(objectId).max(50).optional(),
});

export const dependencySchema = z.object({
  dependsOnTaskId: objectId,
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write a comment first.').max(8000),
  parentId: objectId.optional(),
  mentions: z.array(objectId).max(30).default([]),
});

export const discussionSchema = z.object({
  title: z.string().trim().min(2, 'Discussion title is too short.').max(160),
  channel: z.string().trim().toLowerCase().max(60).default('general'),
  projectId: objectId.optional(),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(2, 'Announcement title is too short.').max(160),
  body: z.string().trim().min(1, 'Write an announcement first.').max(8000),
  projectId: objectId.optional(),
  pinned: z.boolean().default(false),
});

export const announcementUpdateSchema = announcementSchema.partial();

export const pollCreateSchema = z.object({
  question: z.string().trim().min(4, 'Poll question is too short.').max(300),
  options: z.array(z.object({ label: z.string().trim().min(1).max(120) })).min(2).max(8),
  projectId: objectId.optional(),
  closesAt: isoDate.optional(),
});

export const pollVoteSchema = z.object({ optionId: z.string().min(1) });

export const meetingSchema = z.object({
  title: z.string().trim().min(2, 'Meeting title is too short.').max(160),
  startsAt: isoDate,
  durationMinutes: z.number().int().min(5).max(480).default(30),
  meetingUrl: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(4000).optional(),
  projectId: objectId.optional(),
  attendeeIds: z.array(objectId).max(100).default([]),
  status: z.enum(['scheduled', 'completed', 'cancelled']).default('scheduled'),
});

export const meetingUpdateSchema = meetingSchema.partial();

export async function parseJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', 'Request body must be valid JSON.');
  }
  return schema.parse(body);
}
