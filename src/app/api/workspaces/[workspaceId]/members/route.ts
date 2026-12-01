import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { membershipDTO } from '@/server/serialize';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    await requireWorkspaceAccess(request, workspaceId);

    const sp = request.nextUrl.searchParams;
    const roleFilter = sp.get('role') ?? '';
    const q = (sp.get('q') ?? '').trim().toLowerCase();

    const filter: Record<string, unknown> = {
      workspaceId: new Types.ObjectId(workspaceId),
      status: 'active',
    };
    if (roleFilter && roleFilter !== 'all') {
      filter.role = roleFilter;
    }

    const docs = await WorkspaceMembershipModel.find(filter)
      .populate('userId', 'name email headline city avatar')
      .sort({ joinedAt: 1 })
      .lean();

    let items = docs.map((doc) => membershipDTO(doc));
    if (q) {
      items = items.filter(
        (m) =>
          m.user.name.toLowerCase().includes(q) ||
          (m.user.email ?? '').toLowerCase().includes(q) ||
          (m.user.headline ?? '').toLowerCase().includes(q),
      );
    }

    return ok({ items });
  });
}
