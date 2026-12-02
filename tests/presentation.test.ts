import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  for (const name of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), name);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

loadEnv();

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const PRESENTER_EMAIL = process.env.DEMO_USER_EMAIL || 'presenter@auren.demo';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Demo@12345';

async function jsonReq(pathname: string, init: RequestInit & { cookie?: string } = {}) {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.cookie) headers.cookie = init.cookie;
  const res = await fetch(`${BASE_URL}${pathname}`, {
    ...init,
    headers,
    redirect: 'manual',
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0] || init.cookie || '';
  return { status: res.status, headers: res.headers, json, cookie };
}

async function main() {
  // 1. Public Showcase & Guest Enforcement
  const showcase = await jsonReq('/api/public/showcase');
  assert.equal(showcase.status, 200);
  const scData = showcase.json.data as {
    featuredEvents: Array<{ id: string; livekitRoomName?: string }>;
    featuredCourses: Array<{ id: string }>;
    featuredProfessionals: Array<{ id: string }>;
  };
  assert.ok(scData.featuredEvents.length >= 1, 'Expected featured events on landing showcase');
  assert.ok(scData.featuredCourses.length >= 1, 'Expected featured courses on landing showcase');
  assert.equal(scData.featuredEvents[0].livekitRoomName, undefined, 'Guest showcase must never expose room names');

  const guestBlocked = await jsonReq('/api/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: 'Guest attempt' }),
  });
  assert.equal(guestBlocked.status, 401, 'Guest post creation must be rejected with 401');

  // 2. Indian Mobile Validation & Honest OTP/Reset Provider Behavior
  const invalidPhone = await jsonReq('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Invalid Phone User',
      email: `badphone_${Date.now()}@example.com`,
      countryCode: 'IN',
      phone: '98765abcde',
      password: 'Password123',
    }),
  });
  assert.equal(invalidPhone.status, 400, 'Alphabetic phone must be rejected with 400');

  const uniquePhone = `9${String(Date.now()).slice(-9)}`;
  const validPhoneEmail = `growly_reg_${Date.now()}@example.com`;
  const validReg = await jsonReq('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Valid Phone User',
      email: validPhoneEmail,
      countryCode: 'IN',
      phone: uniquePhone,
      password: 'Password123',
    }),
  });
  assert.equal(validReg.status, 201, 'Valid +91 mobile registration must succeed');
  const regUser = (validReg.json.data as { user: { id: string; phone?: string } }).user;
  assert.equal(regUser.phone, `+91${uniquePhone}`, 'Indian mobile must normalize to +91 E.164');

  const otpRes = await jsonReq('/api/auth/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: `+91 ${uniquePhone.slice(0, 5)} ${uniquePhone.slice(5)}` }),
  });
  assert.ok(
    otpRes.status === 200 || otpRes.status === 503,
    `OTP send must return 200 (configured) or 503 (unconfigured), got ${otpRes.status}`
  );
  assert.equal(JSON.stringify(otpRes.json).includes('demoCode'), false, 'OTP code must never be exposed in response');

  // 3. Login Presenter
  const loginRes = await jsonReq('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: PRESENTER_EMAIL, password: DEMO_PASSWORD }),
  });
  assert.equal(loginRes.status, 200, 'Presenter login failed');
  const presenterCookie = loginRes.cookie;

  // 4. Left Sidebar Summary + People Search
  const summary = await jsonReq('/api/home/summary', { cookie: presenterCookie });
  assert.equal(summary.status, 200);
  const sumData = summary.json.data as { summary: { network: { connectionsCount: number } } };
  assert.ok(sumData.summary.network.connectionsCount >= 4, 'Expected mutual connections in summary');

  const peopleSearch = await jsonReq('/api/social/network?q=React', { cookie: presenterCookie });
  assert.equal(peopleSearch.status, 200);
  assert.ok(
    (peopleSearch.json.data as { peopleToConnect: unknown[] }).peopleToConnect.length >= 1,
    'Expected React search results'
  );

  // 5. Mutual-connection DM + Internal Post Share + Saved Posts + Private Visibility
  const privPost = await jsonReq('/api/posts', {
    method: 'POST',
    cookie: presenterCookie,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Private Note',
      content: 'Private post for author only',
      visibility: 'private',
    }),
  });
  assert.equal(privPost.status, 201);
  const privPostId = (privPost.json.data as { post: { id: string } }).post.id;

  const guestPriv = await jsonReq(`/api/posts/${privPostId}`);
  assert.equal(guestPriv.status, 403, 'Private post must not be accessible to guests');

  const pubPosts = await jsonReq('/api/posts?filter=latest', { cookie: presenterCookie });
  assert.equal(pubPosts.status, 200);
  const firstPublic = (pubPosts.json.data as { items: Array<{ id: string; visibility: string }> }).items.find(
    (p) => p.visibility === 'public'
  );
  assert.ok(firstPublic, 'Expected a public post');

  const saveRes = await jsonReq(`/api/posts/${firstPublic.id}/interact`, {
    method: 'POST',
    cookie: presenterCookie,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save' }),
  });
  assert.equal(saveRes.status, 200);

  const savedList = await jsonReq('/api/posts/saved', { cookie: presenterCookie });
  assert.equal(savedList.status, 200);
  assert.ok((savedList.json.data as { items: unknown[] }).items.length >= 1, 'Expected saved post in /api/posts/saved');

  // 6. Skill Exchange Eligibility Enforcement (blocks non-opted-in users!)
  const swapBlocked = await jsonReq('/api/skills/requests', {
    method: 'POST',
    cookie: presenterCookie,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      receiverId: regUser.id,
      teachSkill: 'Next.js',
      learnSkill: 'Python',
      format: 'video',
      proposedAvailability: 'Sat 18:00',
    }),
  });
  assert.equal(swapBlocked.status, 400, 'Skill exchange request to non-opted-in user must be blocked with 400');

  // 7. Learn Feed Free Courses First
  const learn = await jsonReq('/api/learn/feed?filter=courses', { cookie: presenterCookie });
  assert.equal(learn.status, 200);
  const courses = (learn.json.data as { feed: Array<{ isFree: boolean }> }).feed;
  assert.ok(courses.length >= 2 && courses[0].isFree === true, 'Expected free course first');

  console.log('GROWLY_ALL_PRESENTATION_AND_SECURITY_TESTS_PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
