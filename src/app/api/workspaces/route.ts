import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok, parsePagination } from '@/server/http';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import WorkspaceModel from '@/server/models/Workspace';
import { workspaceDTO } from '@/server/serialize';
import { generateWorkspaceIdentifier, logActivity } from '@/server/services';
import { parseJson, workspaceCreateSchema } from '@/server/validation';
import type { WorkspaceRole } from '@/types/work';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const sp = request.nextUrl.searchParams;
    const scope = sp.get('scope') ?? 'all'; // my | joined | public | archived | all
    const q = (sp.get('q') ?? '').trim();
    const category = sp.get('category') ?? '';
    const statusParam = sp.get('status') ?? '';
    const sortParam = sp.get('sort') ?? 'updatedAt'; // updatedAt | createdAt | name
    const { page, limit, skip } = parsePagination(sp, 12);

    const userObjectId = new Types.ObjectId(auth.userId);
    const memberships = await WorkspaceMembershipModel.find({
      userId: userObjectId,
      status: 'active',
    }).lean();

    const roleMap = new Map<string, WorkspaceRole>();
    const memberWsIds: Types.ObjectId[] = [];
    for (const m of memberships) {
      const wsId = String(m.workspaceId);
      roleMap.set(wsId, String(m.role) as WorkspaceRole);
      memberWsIds.push(new Types.ObjectId(wsId));
    }

    const filter: Record<string, unknown> = {};

    if (scope === 'my') {
      filter.ownerId = userObjectId;
      filter.status = statusParam || 'active';
    } else if (scope === 'joined') {
      filter._id = { $in: memberWsIds };
      filter.ownerId = { $ne: userObjectId };
      filter.status = statusParam || 'active';
    } else if (scope === 'public') {
      filter.visibility = 'public';
      filter.status = statusParam || 'active';
    } else if (scope === 'archived') {
      filter._id = { $in: memberWsIds };
      filter.status = 'archived';
    } else {
      filter.$or = [{ _id: { $in: memberWsIds } }, { visibility: 'public' }];
      if (statusParam) filter.status = statusParam;
      else filter.status = 'active';
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const textCond = [{ name: regex }, { description: regex }, { identifier: regex }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: textCond }];
        delete filter.$or;
      } else {
        filter.$or = textCond;
      }
    }

    const sortSpec: Record<string, 1 | -1> =
      sortParam === 'name'
        ? { name: 1 }
        : sortParam === 'createdAt'
          ? { createdAt: -1 }
          : { updatedAt: -1 };

    const [items, total] = await Promise.all([
      WorkspaceModel.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
      WorkspaceModel.countDocuments(filter),
    ]);

    return ok(
      {
        items: items.map((ws) => workspaceDTO(ws, roleMap.get(String(ws._id)))),
      },
      {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    );
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    const body = await parseJson(request, workspaceCreateSchema);
    await connectToDatabase();

    const ownerObjectId = new Types.ObjectId(auth.userId);

    // Prevent duplicate workspace name owned by the same user (case-insensitive).
    const escapedName = body.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const duplicate = await WorkspaceModel.findOne({
      ownerId: ownerObjectId,
      name: new RegExp(`^${escapedName}$`, 'i'),
      status: 'active',
    }).lean();
    if (duplicate) {
      throw errors.conflict('You already have an active workspace with that name.');
    }

    const identifier = await generateWorkspaceIdentifier();
    const workspace = await WorkspaceModel.create({
      identifier,
      name: body.name,
      description: body.description || 'Collaborative workspace on Growly.',
      category: body.category,
      purpose: body.purpose,
      visibility: body.visibility,
      status: 'active',
      logoUrl: body.logoUrl || undefined,
      ownerId: ownerObjectId,
      createdBy: ownerObjectId,
      memberCount: 1,
      projectCount: 0,
    });

    await WorkspaceMembershipModel.create({
      workspaceId: workspace._id,
      userId: ownerObjectId,
      role: 'owner',
      status: 'active',
      joinedAt: new Date(),
    });

    await logActivity(workspace._id, ownerObjectId, 'created the workspace', 'workspace', workspace._id);

    return ok(
      { workspace: workspaceDTO(workspace.toObject(), 'owner', { memberCount: 1, projectCount: 0 }) },
      undefined,
      201,
    );
  });
}
