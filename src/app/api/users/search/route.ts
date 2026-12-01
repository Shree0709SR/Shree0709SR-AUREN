import type { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { requireUser } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import { handleRoute, ok } from '@/server/http';
import UserModel from '@/server/models/User';
import WorkspaceMembershipModel from '@/server/models/WorkspaceMembership';
import { userSummary } from '@/server/serialize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleRoute(async () => {
    const auth = await requireUser(request);
    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const q = (searchParams.get('q') ?? '').trim();
    const workspaceId = searchParams.get('workspaceId') ?? '';

    const excludeIds: Types.ObjectId[] = [new Types.ObjectId(auth.userId)];
    if (workspaceId && Types.ObjectId.isValid(workspaceId)) {
      const members = await WorkspaceMembershipModel.find({
        workspaceId: new Types.ObjectId(workspaceId),
        status: 'active',
      }).select('userId').lean();
      for (const m of members) {
        excludeIds.push(new Types.ObjectId(String(m.userId)));
      }
    }

    const filter: Record<string, unknown> = {
      _id: { $nin: excludeIds },
    };

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await UserModel.find(filter)
      .select('name email headline city avatar')
      .sort({ name: 1 })
      .limit(15)
      .lean();

    return ok({
      items: users.map((u) => userSummary(u)).filter(Boolean),
    });
  });
}
