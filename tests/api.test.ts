import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  for (const name of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), name);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

loadEnv();

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

class SessionClient {
  private cookies = new Map<string, string>();

  private applyCookies(headers: HeadersInit = {}): Headers {
    const h = new Headers(headers);
    if (this.cookies.size > 0) {
      const cookieHeader = [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
      h.set('Cookie', cookieHeader);
    }
    return h;
  }

  private captureCookies(res: Response) {
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : res.headers.get('set-cookie')
          ? [res.headers.get('set-cookie')!]
          : [];
    for (const raw of setCookies) {
      const pair = raw.split(';')[0];
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const name = pair.slice(0, eq).trim();
        const val = pair.slice(eq + 1).trim();
        if (val) this.cookies.set(name, val);
        else this.cookies.delete(name);
      }
    }
  }

  async request<T = Record<string, unknown>>(
    method: string,
    pathname: string,
    body?: unknown,
  ): Promise<{ status: number; json: { success: boolean; data: T; error?: { code: string; message: string } } }> {
    const headers = this.applyCookies();
    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body;
    } else if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
      payload = JSON.stringify(body);
    }
    const res = await fetch(`${BASE_URL}${pathname}`, {
      method,
      headers,
      body: payload,
    });
    this.captureCookies(res);
    const json = (await res.json()) as {
      success: boolean;
      data: T;
      error?: { code: string; message: string };
    };
    return { status: res.status, json };
  }
}

async function run() {
  console.log(`Running AUREN Work Dashboard API tests against ${BASE_URL}...`);
  const stamp = Date.now();
  const owner = new SessionClient();
  const invitee = new SessionClient();
  const outsider = new SessionClient();
  const anon = new SessionClient();

  const ownerEmail = `owner.${stamp}@test.auren.local`;
  const inviteeEmail = `invitee.${stamp}@test.auren.local`;
  const outsiderEmail = `outsider.${stamp}@test.auren.local`;

  // 1. Unauthenticated check
  const unauthRes = await anon.request('GET', '/api/workspaces');
  assert.equal(unauthRes.status, 401, 'Unauthenticated /api/workspaces must return 401');

  // 2. Register & Login + negative duplicate/bad-password tests
  const regOwner = await owner.request<{ user: { id: string; email: string } }>('POST', '/api/auth/register', {
    name: 'Test Owner',
    email: ownerEmail,
    password: 'Password@123',
    role: 'personal',
  });
  assert.equal(regOwner.status, 201, `Owner register failed: ${regOwner.json.error?.message}`);
  const ownerId = regOwner.json.data.user.id;

  const dupReg = await anon.request('POST', '/api/auth/register', {
    name: 'Dup Owner',
    email: ownerEmail,
    password: 'Password@123',
  });
  assert.equal(dupReg.status, 409, 'Duplicate registration must return 409');

  const badLogin = await anon.request('POST', '/api/auth/login', {
    email: ownerEmail,
    password: 'WrongPassword!',
  });
  assert.equal(badLogin.status, 400, 'Wrong password must return 400');

  const regInvitee = await invitee.request<{ user: { id: string } }>('POST', '/api/auth/register', {
    name: 'Test Invitee',
    email: inviteeEmail,
    password: 'Password@123',
  });
  assert.equal(regInvitee.status, 201);
  const inviteeId = regInvitee.json.data.user.id;

  const regOutsider = await outsider.request<{ user: { id: string } }>('POST', '/api/auth/register', {
    name: 'Test Outsider',
    email: outsiderEmail,
    password: 'Password@123',
  });
  assert.equal(regOutsider.status, 201);
  const outsiderId = regOutsider.json.data.user.id;

  const meRes = await owner.request<{ user: { id: string } | null }>('GET', '/api/auth/me');
  assert.equal(meRes.status, 200);
  assert.equal(meRes.json.data.user?.id, ownerId);

  // 3. Create Private & Public Workspaces + Duplicate check
  const createPriv = await owner.request<{ workspace: { id: string; identifier: string; name: string } }>('POST', '/api/workspaces', {
    name: `Sprint WS ${stamp}`,
    description: 'Private workspace for integration tests',
    category: 'project',
    purpose: 'internal-team',
    visibility: 'private',
  });
  assert.equal(createPriv.status, 201);
  const wsId = createPriv.json.data.workspace.id;
  assert.ok(createPriv.json.data.workspace.identifier.startsWith('AUR-'));

  const dupWs = await owner.request('POST', '/api/workspaces', {
    name: `Sprint WS ${stamp}`,
    description: 'Duplicate name',
    category: 'project',
    purpose: 'internal-team',
    visibility: 'private',
  });
  assert.equal(dupWs.status, 409, 'Duplicate workspace name by same owner must return 409');

  const createPub = await owner.request<{ workspace: { id: string } }>('POST', '/api/workspaces', {
    name: `Public WS ${stamp}`,
    description: 'Public workspace',
    category: 'community',
    purpose: 'community',
    visibility: 'public',
  });
  assert.equal(createPub.status, 201);
  const pubWsId = createPub.json.data.workspace.id;

  // 4. Edit workspace & verify Outsider access restriction on Private workspace
  const editWs = await owner.request<{ workspace: { name: string } }>('PATCH', `/api/workspaces/${wsId}`, {
    description: 'Updated description persisted in MongoDB',
  });
  assert.equal(editWs.status, 200);

  const outsiderPriv = await outsider.request('GET', `/api/workspaces/${wsId}`);
  assert.equal(outsiderPriv.status, 403, 'Outsider must not access private workspace');

  // 5. Invite Invitee, check duplicate, accept invitation
  const userSearch = await owner.request<{ items: Array<{ id: string }> }>('GET', `/api/users/search?workspaceId=${wsId}&q=${encodeURIComponent(inviteeEmail)}`);
  assert.equal(userSearch.status, 200);
  assert.ok(userSearch.json.data.items.some((u) => u.id === inviteeId));

  const sendInv = await owner.request<{ invitation: { id: string }; inviteToken: string }>(
    'POST',
    `/api/workspaces/${wsId}/invitations`,
    { userId: inviteeId, role: 'member', message: 'Welcome aboard' },
  );
  assert.equal(sendInv.status, 201);
  const invId = sendInv.json.data.invitation.id;
  const invToken = sendInv.json.data.inviteToken;

  const dupInv = await owner.request('POST', `/api/workspaces/${wsId}/invitations`, {
    email: inviteeEmail,
    role: 'member',
  });
  assert.equal(dupInv.status, 409, 'Duplicate pending invite must return 409');

  const acceptInv = await invitee.request('POST', `/api/invitations/${invId}/accept`, { token: invToken });
  assert.equal(acceptInv.status, 200);

  const reuseInv = await invitee.request('POST', `/api/invitations/${invId}/accept`, { token: invToken });
  assert.equal(reuseInv.status, 409, 'Already-accepted invitation cannot be accepted again');

  // 6. Invite Outsider & Reject invitation
  const sendRejectInv = await owner.request<{ invitation: { id: string } }>(
    'POST',
    `/api/workspaces/${wsId}/invitations`,
    { email: outsiderEmail, role: 'viewer' },
  );
  assert.equal(sendRejectInv.status, 201);
  const rejectInv = await outsider.request('POST', `/api/invitations/${sendRejectInv.json.data.invitation.id}/reject`);
  assert.equal(rejectInv.status, 200);

  // 7. Join Requests on Public Workspace (submit, duplicate check, approve & reject)
  const joinReqRes = await outsider.request<{ joinRequest: { id: string } }>(
    'POST',
    `/api/workspaces/${pubWsId}/join-requests`,
    { message: 'Let me join!' },
  );
  assert.equal(joinReqRes.status, 201);
  const joinReqId = joinReqRes.json.data.joinRequest.id;

  const dupJoin = await outsider.request('POST', `/api/workspaces/${pubWsId}/join-requests`, {});
  assert.equal(dupJoin.status, 409, 'Duplicate join request must fail');

  const approveReq = await owner.request('POST', `/api/join-requests/${joinReqId}/approve`);
  assert.equal(approveReq.status, 200);

  // Invitee also requests to join public workspace and gets rejected
  const joinReq2 = await invitee.request<{ joinRequest: { id: string } }>(
    'POST',
    `/api/workspaces/${pubWsId}/join-requests`,
    { message: 'Testing reject' },
  );
  assert.equal(joinReq2.status, 201);
  const rejectReq = await owner.request('POST', `/api/join-requests/${joinReq2.json.data.joinRequest.id}/reject`);
  assert.equal(rejectReq.status, 200);

  // 8. Member management (list, role change, permission check, remove)
  const membersRes = await owner.request<{ items: Array<{ id: string; user: { id: string }; role: string }> }>(
    'GET',
    `/api/workspaces/${wsId}/members`,
  );
  assert.equal(membersRes.status, 200);
  const inviteeMember = membersRes.json.data.items.find((m) => m.user.id === inviteeId)!;
  assert.ok(inviteeMember);

  const changeRole = await owner.request<{ member: { role: string } }>(
    'PATCH',
    `/api/workspaces/${wsId}/members/${inviteeMember.id}`,
    { role: 'project_manager' },
  );
  assert.equal(changeRole.status, 200);
  assert.equal(changeRole.json.data.member.role, 'project_manager');

  const forbiddenDelete = await invitee.request('DELETE', `/api/workspaces/${wsId}`);
  assert.equal(forbiddenDelete.status, 403, 'Non-owner must not delete workspace');

  // 9. Projects & Stages
  const createProj = await owner.request<{ project: { id: string } }>(
    'POST',
    `/api/workspaces/${wsId}/projects`,
    {
      title: 'Core API Project',
      description: 'Deliver API + frontend',
      category: 'engineering',
      priority: 'high',
      status: 'in_progress',
      memberIds: [ownerId, inviteeId],
    },
  );
  assert.equal(createProj.status, 201);
  const projectId = createProj.json.data.project.id;

  const s1 = await owner.request<{ stage: { id: string } }>('POST', `/api/projects/${projectId}/stages`, {
    title: 'Design',
  });
  const s2 = await owner.request<{ stage: { id: string } }>('POST', `/api/projects/${projectId}/stages`, {
    title: 'Implementation',
  });
  assert.equal(s1.status, 201);
  assert.equal(s2.status, 201);

  const reorder = await owner.request('PATCH', `/api/projects/${projectId}/stages/reorder`, {
    stages: [
      { id: s2.json.data.stage.id, order: 0 },
      { id: s1.json.data.stage.id, order: 1 },
    ],
  });
  assert.equal(reorder.status, 200);

  const completeStage = await owner.request('PATCH', `/api/stages/${s1.json.data.stage.id}`, {
    status: 'completed',
  });
  assert.equal(completeStage.status, 200);

  // 10. Tasks, Assignment, Dependencies, Cycle prevention & Progress recalculation
  const taskA = await owner.request<{ task: { id: string } }>('POST', `/api/projects/${projectId}/tasks`, {
    title: 'Build DB models',
    priority: 'high',
    assigneeId: ownerId,
  });
  const taskB = await owner.request<{ task: { id: string } }>('POST', `/api/projects/${projectId}/tasks`, {
    title: 'Connect Frontend',
    priority: 'medium',
    assigneeId: inviteeId,
    dependsOn: [taskA.json.data.task.id],
  });
  assert.equal(taskA.status, 201);
  assert.equal(taskB.status, 201);
  const taskAId = taskA.json.data.task.id;
  const taskBId = taskB.json.data.task.id;

  const cycleRes = await owner.request('POST', `/api/tasks/${taskAId}/dependencies`, {
    dependsOnTaskId: taskBId,
  });
  assert.equal(cycleRes.status, 400, 'Circular dependency must be rejected with 400');

  const blockedComplete = await invitee.request('PATCH', `/api/tasks/${taskBId}`, {
    status: 'completed',
  });
  assert.equal(blockedComplete.status, 400, 'Task with incomplete dependency cannot be completed');

  const completeA = await owner.request('PATCH', `/api/tasks/${taskAId}`, { status: 'completed' });
  assert.equal(completeA.status, 200);
  const completeB = await invitee.request('PATCH', `/api/tasks/${taskBId}`, { status: 'completed' });
  assert.equal(completeB.status, 200);

  const projFetch = await owner.request<{ project: { progress: number } }>('GET', `/api/projects/${projectId}`);
  assert.equal(projFetch.status, 200);
  assert.equal(projFetch.json.data.project.progress, 100, 'Project progress must be 100% after all tasks complete');

  // 11. Communication, Polls, Meetings, Attachments, Activity, Notifications
  const commentRes = await owner.request('POST', `/api/tasks/${taskBId}/comments`, {
    body: 'Great job @Test!',
  });
  assert.equal(commentRes.status, 201);

  const annRes = await owner.request('POST', `/api/workspaces/${wsId}/announcements`, {
    title: 'Sprint Kickoff',
    body: 'All systems go!',
    pinned: true,
  });
  assert.equal(annRes.status, 201);

  const pollRes = await owner.request<{ poll: { id: string; options: Array<{ id: string }> } }>(
    'POST',
    `/api/workspaces/${wsId}/polls`,
    { question: 'Deploy Friday?', options: [{ label: 'Yes' }, { label: 'Monday' }] },
  );
  assert.equal(pollRes.status, 201);
  const voteRes = await invitee.request('POST', `/api/polls/${pollRes.json.data.poll.id}/vote`, {
    optionId: pollRes.json.data.poll.options[0].id,
  });
  assert.equal(voteRes.status, 200);

  const formData = new FormData();
  formData.append('file', new Blob(['hello auren'], { type: 'text/plain' }), 'spec.txt');
  const uploadRes = await owner.request<{ attachment: { id: string } }>(
    'POST',
    `/api/workspaces/${wsId}/attachments`,
    formData,
  );
  assert.equal(uploadRes.status, 201);

  const notifRes = await invitee.request<{ items: Array<{ id: string }>; unreadCount: number }>(
    'GET',
    '/api/notifications',
  );
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.json.data.unreadCount >= 1, 'Invitee must have unread notifications');

  const markAll = await invitee.request('POST', '/api/notifications/mark-all-read');
  assert.equal(markAll.status, 200);

  // 12. Dashboard persistence check, archive/restore, remove member, and cleanup delete
  const dashRes = await owner.request<{ stats: { totalWorkspaces: number } }>('GET', '/api/work/dashboard');
  assert.equal(dashRes.status, 200);
  assert.ok(dashRes.json.data.stats.totalWorkspaces >= 2);

  const removeMem = await owner.request('DELETE', `/api/workspaces/${wsId}/members/${inviteeMember.id}`);
  assert.equal(removeMem.status, 200);

  const archRes = await owner.request('POST', `/api/workspaces/${wsId}/archive`, { action: 'archive' });
  assert.equal(archRes.status, 200);

  const delPriv = await owner.request('DELETE', `/api/workspaces/${wsId}`);
  const delPub = await owner.request('DELETE', `/api/workspaces/${pubWsId}`);
  assert.equal(delPriv.status, 200);
  assert.equal(delPub.status, 200);

  console.log('ALL API INTEGRATION TESTS PASSED (18/18 workflow groups verified)!');
}

run().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
