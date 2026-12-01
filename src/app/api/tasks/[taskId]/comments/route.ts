import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import CommentModel from '@/server/models/Comment';
import TaskModel from '@/server/models/Task';
import { commentDTO } from '@/server/serialize';
import { logActivity, notifyUsers, resolveMentions } from '@/server/services';
import { commentSchema, parseJson } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ taskId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const task = await TaskModel.findById(taskId).lean();
    if (!task) throw errors.notFound('Task');

    await requireWorkspaceAccess(request, String(task.workspaceId));

    const comments = await CommentModel.find({
      workspaceId: task.workspaceId,
      targetType: 'task',
      targetId: task._id,
    })
      .populate('authorId', 'name email headline city avatar')
      .sort({ createdAt: 1 })
      .lean();

    return ok({ items: comments.map((c) => commentDTO(c)) });
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { taskId } = await params;
    await connectToDatabase();
    if (!Types.ObjectId.isValid(taskId)) throw errors.notFound('Task');

    const task = await TaskModel.findById(taskId).lean();
    if (!task) throw errors.notFound('Task');

    const workspaceId = String(task.workspaceId);
    const access = await requireWorkspaceAccess(request, workspaceId, [
      'owner',
      'admin',
      'project_manager',
      'member',
    ]);

    const body = await parseJson(request, commentSchema);
    const mentions = await resolveMentions(body.body, task.workspaceId, body.mentions);

    const comment = await CommentModel.create({
      workspaceId: task.workspaceId,
      targetType: 'task',
      targetId: task._id,
      parentId: body.parentId ? new Types.ObjectId(body.parentId) : undefined,
      authorId: new Types.ObjectId(access.auth.userId),
      body: body.body,
      mentions: mentions.map((id) => new Types.ObjectId(id)),
    });

    const mentionTargets = mentions.filter((id) => id !== access.auth.userId);
    const assigneeNotify =
      task.assigneeId && String(task.assigneeId) !== access.auth.userId && !mentionTargets.includes(String(task.assigneeId))
        ? [String(task.assigneeId)]
        : [];

    await Promise.all([
      logActivity(workspaceId, access.auth.userId, `commented on task "${task.title}"`, 'comment', comment._id),
      notifyUsers(mentionTargets, {
        type: 'mention',
        title: `${access.auth.user.name} mentioned you`,
        body: `In task "${task.title}": ${body.body.slice(0, 140)}`,
        href: `/work/${workspaceId}?tab=tasks`,
        workspaceId,
        projectId: task.projectId,
        taskId: task._id,
      }),
      notifyUsers(assigneeNotify, {
        type: 'comment',
        title: `New comment on ${task.title}`,
        body: `${access.auth.user.name}: ${body.body.slice(0, 140)}`,
        href: `/work/${workspaceId}?tab=tasks`,
        workspaceId,
        projectId: task.projectId,
        taskId: task._id,
      }),
    ]);

    await comment.populate('authorId', 'name email headline city avatar');
    return ok({ comment: commentDTO(comment.toObject()) }, undefined, 201);
  });
}
