import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

class SessionClient {
  private cookies = new Map<string, string>();

  private applyCookies(headers: HeadersInit = {}): Headers {
    const h = new Headers(headers);
    if (this.cookies.size > 0) {
      h.set('Cookie', [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; '));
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
    const res = await fetch(`${BASE_URL}${pathname}`, { method, headers, body: payload });
    this.captureCookies(res);
    const json = (await res.json()) as { success: boolean; data: T; error?: { code: string; message: string } };
    return { status: res.status, json };
  }
}

async function registerUser(name: string, email: string) {
  const client = new SessionClient();
  const res = await client.request<{ user: { id: string } }>('POST', '/api/auth/register', {
    name,
    email,
    password: 'Password@123',
  });
  assert.equal(res.status, 201, `Register failed for ${email}: ${res.json.error?.message}`);
  return { client, id: res.json.data.user.id };
}

async function completeProfile(client: SessionClient, name: string, teach: string, want: string) {
  const res = await client.request<{ profile: { isExchangeReady: boolean; completionScore: number } }>('PUT', '/api/skills/profile', {
    displayName: name,
    headline: `${teach} Specialist`,
    about: `Experienced in ${teach} and eager to learn ${want} through AUREN skill exchanges.`,
    currentRole: 'Engineer',
    education: 'B.Tech',
    city: 'Bangalore',
    skillsOffered: [{ name: teach, proficiency: 'expert' }],
    skillsWanted: [want],
    learningInterests: [want],
    availability: [{ day: 'Sat', startTime: '18:00', endTime: '20:00' }],
    preferredMethod: 'video',
    languages: ['English'],
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.profile.isExchangeReady, true);
}

async function run() {
  console.log(`Running AUREN Platform Upgrade tests against ${BASE_URL}...`);
  const stamp = Date.now();

  const host = await registerUser('Host User', `host.${stamp}@test.auren.local`);
  const learner = await registerUser('Learner User', `learner.${stamp}@test.auren.local`);
  const outsider = await registerUser('Outsider User', `outsider.${stamp}@test.auren.local`);

  // ── 1. LEARNING: Host Live, Host Webinar, Approval, Capacity, Early Join Gate, Courses ──
  const liveRes = await host.client.request<{ event: { id: string; status: string } }>('POST', '/api/learn/events', {
    eventType: 'live_session',
    title: `Instant Live ${stamp}`,
    description: 'Interactive live coding session on AUREN.',
    category: 'Web Dev',
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 7200000).toISOString(),
    accessType: 'public',
    status: 'live',
  });
  assert.equal(liveRes.status, 201);
  assert.equal(liveRes.json.data.event.status, 'live');

  const futureStart = new Date(Date.now() + 3 * 3600000);
  const futureEnd = new Date(futureStart.getTime() + 3600000);
  const webRes = await host.client.request<{ event: { id: string } }>('POST', '/api/learn/events', {
    eventType: 'webinar',
    title: `Scheduled Webinar ${stamp}`,
    description: 'Deep dive into distributed systems and architecture.',
    category: 'Web Dev',
    startsAt: futureStart.toISOString(),
    endsAt: futureEnd.toISOString(),
    accessType: 'selected_attendee',
    approvalRequired: true,
    maxParticipants: 1,
    status: 'published',
  });
  assert.equal(webRes.status, 201);
  const webId = webRes.json.data.event.id;

  // Learner registers (pending approval)
  const regRes = await learner.client.request<{ registration: { status: string } }>(
    'POST',
    `/api/learn/events/${webId}/register`,
    {},
  );
  assert.equal(regRes.status, 201);
  assert.equal(regRes.json.data.registration.status, 'pending');

  // Organizer approves learner
  const detailHost = await host.client.request<{ organizerDashboard: { registrations: Array<{ id: string }> } }>(
    'GET',
    `/api/learn/events/${webId}`,
  );
  const regId = detailHost.json.data.organizerDashboard.registrations[0].id;
  const approveRes = await host.client.request(
    'PATCH',
    `/api/learn/events/${webId}/registrations/${regId}`,
    { status: 'approved' },
  );
  assert.equal(approveRes.status, 200);

  // Early join MUST be blocked by server (403)
  const earlyEventJoin = await learner.client.request('POST', '/api/livekit/token', {
    kind: 'learning_event',
    targetId: webId,
  });
  assert.equal(earlyEventJoin.status, 403, 'Early webinar join must be blocked by server');

  // Course creation & free enrollment + progress
  const courseRes = await host.client.request<{ id: string }>('POST', '/api/learn/courses', {
    title: `Free Course ${stamp}`,
    description: 'Complete guide to TypeScript and Next.js.',
    category: 'Web Dev',
    isFree: true,
    initialModuleTitle: 'Module 1',
    initialLessonTitle: 'Lesson 1',
  });
  assert.equal(courseRes.status, 201);
  const courseId = courseRes.json.data.id;

  const freeEnroll = await learner.client.request<{ enrolled: boolean }>('POST', `/api/learn/courses/${courseId}/enroll`);
  assert.equal(freeEnroll.status, 201);
  assert.equal(freeEnroll.json.data.enrolled, true);

  // Paid course enrollment without Stripe key must NOT fake success
  const paidCourse = await host.client.request<{ id: string }>('POST', '/api/learn/courses', {
    title: `Paid Course ${stamp}`,
    description: 'Advanced system design masterclass.',
    category: 'Web Dev',
    isFree: false,
    price: 1499,
  });
  assert.equal(paidCourse.status, 201);
  const paidEnroll = await learner.client.request('POST', `/api/learn/courses/${paidCourse.json.data.id}/enroll`);
  assert.notEqual(paidEnroll.status, 201, 'Paid course must not enroll without verified payment');

  // ── 2. SKILLS: Profile Completion Gate + Max 5 Active Swaps Rule + Session Time Gate ──
  const incompleteReq = await host.client.request('POST', '/api/skills/requests', {
    receiverId: learner.id,
    teachSkill: 'React',
    learnSkill: 'Python',
    proposedAvailability: 'Sat 6 PM',
  });
  assert.equal(incompleteReq.status, 400, 'Incomplete profile must be blocked from sending swap request');

  await completeProfile(host.client, 'Host User', 'React', 'Python');
  await completeProfile(learner.client, 'Learner User', 'Python', 'React');

  // Create 5 partners and accept 5 swaps for host; 6th MUST fail with 409 SWAP_LIMIT_REACHED
  const swapIds: string[] = [];
  for (let i = 1; i <= 6; i += 1) {
    const p = await registerUser(`Partner ${i}`, `p${i}.${stamp}@test.auren.local`);
    await completeProfile(p.client, `Partner ${i}`, 'Python', 'React');
    const req = await host.client.request<{ id: string }>('POST', '/api/skills/requests', {
      receiverId: p.id,
      teachSkill: 'React',
      learnSkill: 'Python',
      proposedAvailability: 'Sat 6 PM',
    });
    assert.equal(req.status, 201);
    const resp = await p.client.request<{ swapId?: string }>('POST', `/api/skills/requests/${req.json.data.id}/respond`, {
      action: 'accept',
    });
    if (i <= 5) {
      assert.equal(resp.status, 200, `Swap ${i} should succeed`);
      swapIds.push(resp.json.data.swapId!);
    } else {
      assert.equal(resp.status, 409, '6th active accepted swap must be blocked with 409 SWAP_LIMIT_REACHED');
    }
  }

  // Schedule a future session on swap 1 and verify early join is blocked (403)
  const swap1Id = swapIds[0];
  const sessStart = new Date(Date.now() + 2 * 3600000);
  const sessEnd = new Date(sessStart.getTime() + 3600000);
  const schedRes = await host.client.request<{ id: string }>('POST', `/api/skills/swaps/${swap1Id}`, {
    startsAt: sessStart.toISOString(),
    endsAt: sessEnd.toISOString(),
  });
  assert.equal(schedRes.status, 201);

  const earlySwapJoin = await host.client.request('POST', '/api/livekit/token', {
    kind: 'swap_session',
    targetId: schedRes.json.data.id,
  });
  assert.equal(earlySwapJoin.status, 403, 'Unconfirmed/early swap session join must be blocked');

  // ── 3. HOME FEED & SOCIAL: Public vs Followers Visibility + Follow & Connect ──
  const privPost = await host.client.request<{ post: { id: string } }>('POST', '/api/posts', {
    content: `Followers only update ${stamp} #auren`,
    visibility: 'followers',
  });
  assert.equal(privPost.status, 201);
  const privPostId = privPost.json.data.post.id;

  const outsiderGetPriv = await outsider.client.request('GET', `/api/posts/${privPostId}`);
  assert.equal(outsiderGetPriv.status, 403, 'Non-follower must not access followers-only post');

  // Learner follows Host, then CAN read followers-only post
  const followRes = await learner.client.request<{ following: boolean }>('POST', '/api/social/follow', {
    targetUserId: host.id,
  });
  assert.equal(followRes.status, 201);
  assert.equal(followRes.json.data.following, true);

  const learnerGetPriv = await learner.client.request('GET', `/api/posts/${privPostId}`);
  assert.equal(learnerGetPriv.status, 200, 'Follower must be able to read followers-only post');

  // Distinct Connection request & accept
  const connSend = await learner.client.request('POST', '/api/social/connect', {
    targetUserId: host.id,
    action: 'send',
  });
  assert.equal(connSend.status, 201);
  const connAccept = await host.client.request('POST', '/api/social/connect', {
    targetUserId: learner.id,
    action: 'accept',
  });
  assert.equal(connAccept.status, 200);

  // ── 4. AI ENDPOINT: Verify clean behavior (either real Gemini 200 or explicit 503 if no key) ──
  const aiRes = await host.client.request('POST', '/api/ai/chat', {
    prompt: 'Suggest 2 skills to learn next.',
    section: 'learning',
  });
  assert.ok(
    aiRes.status === 200 || aiRes.status === 503 || aiRes.status === 429,
    `AI endpoint returned unexpected status ${aiRes.status}`,
  );
  console.log(`AI endpoint check returned HTTP ${aiRes.status} (expected 200 if GEMINI_API_KEY set, 503 if unconfigured).`);

  console.log('ALL PLATFORM UPGRADE TESTS PASSED!');
}

run().catch((err) => {
  console.error('PLATFORM TEST FAILURE:', err);
  process.exit(1);
});
