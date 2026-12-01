import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok, parsePagination } from '@/server/http';
import ActivityLogModel from '@/server/models/ActivityLog';
import { activityDTO } from '@/server/serialize';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const { page, limit, skip } = parsePagination(request.nextUrl.searchParams, 20);
    const filter = { workspaceId: new Types.ObjectId(workspaceId) };

    const [items, total] = await Promise.all([
      ActivityLogModel.find(filter)
        .populate('actorId', 'name email headline city avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLogModel.countDocuments(filter),
    ]);

    return ok(
      { items: items.map((item) => activityDTO(item)) },
      { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    );
  });
}
