import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import ActivityLogModel from '@/server/models/ActivityLog';
import AnnouncementModel from '@/server/models/Announcement';
import CommentModel from '@/server/models/Comment';
import DecisionPollModel from '@/server/models/DecisionPoll';
import DiscussionModel from '@/server/models/Discussion';
import FileAttachmentModel from '@/server/models/FileAttachment';
import MeetingModel from '@/server/models/Meeting';
import NotificationModel from '@/server/models/Notification';
import ProjectModel from '@/server/models/Project';
import ProjectStageModel from '@/server/models/ProjectStage';
import TaskDependencyModel from '@/server/models/TaskDependency';
import TaskModel from '@/server/models/Task';
import WorkspaceInvitationModel from '@/server/models/WorkspaceInvitation';
import WorkspaceJoinRequestModel from '@/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { storage } from '@/server/storage';
import type { NotificationType } from '@/types/work';

type ObjectIdLike = Types.ObjectId | string;

function objectId(value: ObjectIdLike): Types.ObjectId | null {
  const id = String(value);
  return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null;
}

function requiredObjectId(value: ObjectIdLike): Types.ObjectId {
  const id = objectId(value);
  if (!id) throw new Error(`Invalid ObjectId: ${String(value)}`);
  return id;
}

export interface NotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  workspaceId?: ObjectIdLike;
  projectId?: ObjectIdLike;
  taskId?: ObjectIdLike;
}

export async function notifyUsers(userIds: ObjectIdLike[], input: NotificationInput): Promise<void> {
  const unique = [...new Set(userIds.map((id) => String(id)))];
  const docs = unique
    .map((id) => objectId(id))
    .filter((id): id is Types.ObjectId => Boolean(id))
    .map((userId) => ({
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href,
      workspaceId: input.workspaceId ? requiredObjectId(input.workspaceId) : undefined,
      projectId: input.projectId ? requiredObjectId(input.projectId) : undefined,
      taskId: input.taskId ? requiredObjectId(input.taskId) : undefined,
    }));
  if (docs.length) {
    await NotificationModel.insertMany(docs, { ordered: false });
  }
}

export async function activeMemberIds(workspaceId: ObjectIdLike): Promise<string[]> {
  const members = await WorkspaceMembershipModel.find({
    workspaceId: requiredObjectId(workspaceId),
    status: 'active',
  }).select('userId').lean();
  return members.map((member) => String(member.userId));
}

export async function notifyWorkspaceMembers(
  workspaceId: ObjectIdLike,
  excludeUserId: ObjectIdLike | undefined,
  input: NotificationInput,
): Promise<void> {
  const ids = (await activeMemberIds(workspaceId)).filter(
    (id) => !excludeUserId || id !== String(excludeUserId),
  );
  await notifyUsers(ids, input);
}

export async function logActivity(
  workspaceId: ObjectIdLike,
  actorId: ObjectIdLike,
  action: string,
  targetType: string,
  targetId?: ObjectIdLike,
  details?: string,
): Promise<void> {
  await ActivityLogModel.create({
    workspaceId: requiredObjectId(workspaceId),
    actorId: requiredObjectId(actorId),
    action,
    targetType,
    targetId: targetId ? requiredObjectId(targetId) : undefined,
    details,
  });
}

/** Resolves @mentions written as @email, @userId, or @firstName. */
export async function resolveMentions(
  body: string,
  workspaceId: ObjectIdLike,
  explicitIds: string[] = [],
): Promise<string[]> {
  const members = await WorkspaceMembershipModel.find({
    workspaceId: requiredObjectId(workspaceId),
    status: 'active',
  }).populate<{ userId: { _id: Types.ObjectId; name: string; email: string } }>(
    'userId', 'name email',
  ).lean();
  const tokens = (body.match(/@([A-Za-z0-9._@-]+)/g) ?? [])
    .map((token) => token.slice(1).toLowerCase());
  const resolved: string[] = [...explicitIds];
  for (const member of members) {
    const user = member.userId;
    if (!user) continue;
    const candidates = [
      String(user._id).toLowerCase(),
      String(user.email ?? '').toLowerCase(),
      String(user.email ?? '').split('@')[0].toLowerCase(),
      String(user.name ?? '').split(/\s+/)[0]?.toLowerCase(),
    ].filter(Boolean);
    if (tokens.some((token) => candidates.includes(token))) {
      resolved.push(String(user._id));
    }
  }
  return [...new Set(resolved.filter((id) => Types.ObjectId.isValid(id)))];
}

export async function recalculateProjectProgress(projectId: ObjectIdLike): Promise<void> {
  if (!Types.ObjectId.isValid(String(projectId))) return;
  const [total, completed] = await Promise.all([
    TaskModel.countDocuments({ projectId: new Types.ObjectId(String(projectId)) }),
    TaskModel.countDocuments({
      projectId: new Types.ObjectId(String(projectId)),
      status: 'completed',
    }),
  ]);
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  await ProjectModel.updateOne(
    { _id: new Types.ObjectId(String(projectId)) },
    { $set: { progress } },
  );
}

/** Returns true when adding taskId -> dependsOnTaskId would create a cycle. */
export async function wouldCreateDependencyCycle(
  taskId: ObjectIdLike,
  dependsOnTaskId: ObjectIdLike,
): Promise<boolean> {
  const start = String(dependsOnTaskId);
  const target = String(taskId);
  if (start === target) return true;
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    if (current === target) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    if (!Types.ObjectId.isValid(current)) continue;
    const deps = await TaskDependencyModel.find({
      taskId: new Types.ObjectId(current),
    }).select('dependsOnTaskId').lean();
    for (const dep of deps) {
      queue.push(String(dep.dependsOnTaskId));
    }
  }
  return false;
}

export async function createDependencies(
  workspaceId: ObjectIdLike,
  taskId: ObjectIdLike,
  dependsOnTaskIds: ObjectIdLike[],
): Promise<void> {
  const docs = [...new Set(dependsOnTaskIds.map(String))]
    .filter((id) => Types.ObjectId.isValid(id))
    .filter((id) => id !== String(taskId))
    .map((dependsOnTaskId) => ({
      workspaceId: new Types.ObjectId(String(workspaceId)),
      taskId: new Types.ObjectId(String(taskId)),
      dependsOnTaskId: new Types.ObjectId(dependsOnTaskId),
    }));
  if (docs.length) {
    await TaskDependencyModel.insertMany(docs, { ordered: false });
  }
}

/** Generate a unique human-readable workspace identifier (e.g. AUR-4F8A). */
export async function generateWorkspaceIdentifier(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const suffix = randomBytes(2).toString('hex').toUpperCase();
    const candidate = `AUR-${suffix}`;
    const exists = await WorkspaceModel.exists({ identifier: candidate });
    if (!exists) return candidate;
  }
  return `AUR-${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

/** Cascade delete all workspace records and stored file attachments. */
export async function deleteWorkspaceCascade(workspaceId: ObjectIdLike): Promise<void> {
  const wsId = requiredObjectId(workspaceId);
  const attachments = await FileAttachmentModel.find({ workspaceId: wsId }).select('storageKey').lean();
  await Promise.all(attachments.map((file) => storage.remove(file.storageKey)));
  await Promise.all([
    WorkspaceMembershipModel.deleteMany({ workspaceId: wsId }),
    WorkspaceInvitationModel.deleteMany({ workspaceId: wsId }),
    WorkspaceJoinRequestModel.deleteMany({ workspaceId: wsId }),
    ProjectModel.deleteMany({ workspaceId: wsId }),
    ProjectStageModel.deleteMany({ workspaceId: wsId }),
    TaskModel.deleteMany({ workspaceId: wsId }),
    TaskDependencyModel.deleteMany({ workspaceId: wsId }),
    AnnouncementModel.deleteMany({ workspaceId: wsId }),
    DiscussionModel.deleteMany({ workspaceId: wsId }),
    CommentModel.deleteMany({ workspaceId: wsId }),
    DecisionPollModel.deleteMany({ workspaceId: wsId }),
    MeetingModel.deleteMany({ workspaceId: wsId }),
    FileAttachmentModel.deleteMany({ workspaceId: wsId }),
    ActivityLogModel.deleteMany({ workspaceId: wsId }),
    NotificationModel.deleteMany({ workspaceId: wsId }),
    WorkspaceModel.deleteOne({ _id: wsId }),
  ]);
}

/** Generate deadline reminder notifications for tasks due within 24 hours without duplicating. */
export async function emitDueTaskReminders(userId?: ObjectIdLike): Promise<number> {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const query: Record<string, unknown> = {
    status: { $nin: ['completed'] },
    deadline: { $gte: now, $lte: soon },
    assigneeId: userId ? requiredObjectId(userId) : { $exists: true, $ne: null },
  };
  const tasks = await TaskModel.find(query).lean();
  let created = 0;
  for (const task of tasks) {
    if (!task.assigneeId) continue;
    const existing = await NotificationModel.exists({
      userId: task.assigneeId,
      taskId: task._id,
      type: 'task_due',
      createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
    });
    if (existing) continue;
    await NotificationModel.create({
      userId: task.assigneeId,
      type: 'task_due',
      title: `Deadline approaching: ${task.title}`,
      body: `This task is due within 24 hours.`,
      href: `/work/${String(task.workspaceId)}?tab=tasks`,
      workspaceId: task.workspaceId,
      projectId: task.projectId,
      taskId: task._id,
    });
    created += 1;
  }
  return created;
}
