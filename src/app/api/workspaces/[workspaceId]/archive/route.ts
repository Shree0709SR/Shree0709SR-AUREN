import type { NextRequest } from 'next/server';
import { requireWorkspaceAccess } from '@/server/rbac';
import { connectToDatabase } from '@/server/db/connection';
import { errors, handleRoute, ok } from '@/server/http';
import WorkspaceModel from '@/server/models/Workspace';
import { workspaceDTO } from '@/server/serialize';
import { logActivity } from '@/server/services';
import { parseJson, workspaceArchiveSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ workspaceId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  return handleRoute(async () => {
    const { workspaceId } = await params;
    await connectToDatabase();
    const access = await requireWorkspaceAccess(request, workspaceId, ['owner', 'admin']);

    let action: 'archive' | 'restore' = 'archive';
    try {
      const parsed = await parseJson(request, workspaceArchiveSchema);
      action = parsed.action;
    } catch {
      action = access.workspace.status === 'archived' ? 'restore' : 'archive';
    }

    const nextStatus = action === 'restore' ? 'active' : 'archived';
    const updated = await WorkspaceModel.findByIdAndUpdate(
      workspaceId,
      { $set: { status: nextStatus } },
      { new: true },
    ).lean();
    if (!updated) throw errors.notFound('Workspace');

    await logActivity(
      workspaceId,
      access.auth.userId,
      nextStatus === 'archived' ? 'archived the workspace' : 'restored the workspace',
      'workspace',
      workspaceId,
    );

    return ok({ workspace: workspaceDTO(updated, access.role) });
  });
}
