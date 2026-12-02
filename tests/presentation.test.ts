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
  // 1. Demo config
  const cfg = await jsonReq('/api/auth/demo-config');
  assert.equal(cfg.status, 200);
  const cfgData = cfg.json.data as { demoMode: boolean; presenterEmail?: string };
  assert.equal(cfgData.demoMode, true, 'Expected demoMode=true');
  assert.equal(cfgData.presenterEmail, PRESENTER_EMAIL);
  assert.equal(JSON.stringify(cfg.json).includes(DEMO_PASSWORD), false, 'Password must never leak in demo-config');

  // 2. Google OAuth route responds cleanly (redirect)
  const googleRes = await jsonReq('/api/auth/google');
  assert.equal(googleRes.status, 307, 'Expected redirect from /api/auth/google');

  // 3. OTP send + verify for Presenter phone (+919876543200)
  const otpSend = await jsonReq('/api/auth/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '+919876543200' }),
  });
  assert.equal(otpSend.status, 200, `OTP send failed: ${JSON.stringify(otpSend.json)}`);
  const demoCode = (otpSend.json.data as { demoCode?: string }).demoCode;
  assert.ok(demoCode && /^\d{6}$/.test(demoCode), 'Expected 6-digit demoCode in DEMO_MODE=true');

  const otpVerify = await jsonReq('/api/auth/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '+919876543200', otp: demoCode }),
  });
  assert.equal(otpVerify.status, 200, `OTP verify failed: ${JSON.stringify(otpVerify.json)}`);
  const presenterCookie = otpVerify.cookie;
  assert.ok(presenterCookie.includes('hunar_session='), 'Expected session cookie after OTP login');

  // 4. Forgot password + Reset password on a temporary test user
  const tempEmail = `reset_test_${Date.now()}@example.com`;
  const reg = await jsonReq('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Reset Tester',
      email: tempEmail,
      password: 'OldPassword123',
    }),
  });
  assert.equal(reg.status, 201);

  const forgot = await jsonReq('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: tempEmail }),
  });
  assert.equal(forgot.status, 200);
  const demoLink = (forgot.json.data as { demoLink?: string }).demoLink;
  assert.ok(demoLink && demoLink.includes('token='), 'Expected demoLink with token');
  const token = new URL(demoLink).searchParams.get('token')!;

  const reset = await jsonReq('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password: 'NewPassword456' }),
  });
  assert.equal(reset.status, 200);

  const loginNew = await jsonReq('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: tempEmail, password: 'NewPassword456' }),
  });
  assert.equal(loginNew.status, 200, 'Expected login to succeed with reset password');

  // 5. Mutual-connection DM authorization
  const dmList = await jsonReq('/api/messages', { cookie: presenterCookie });
  assert.equal(dmList.status, 200);
  const convs = (dmList.json.data as { conversations: Array<{ peer: { id: string; name: string } }> }).conversations;
  assert.ok(convs.length >= 4, 'Expected at least 4 mutual connection conversations');

  // Send DM to Rahul (connected) -> 201
  const rahulConv = convs.find((c) => c.peer.name.includes('Rahul'));
  assert.ok(rahulConv, 'Expected Rahul in mutual connections');
  const dmOk = await jsonReq('/api/messages', {
    method: 'POST',
    cookie: presenterCookie,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipientId: rahulConv.peer.id, content: 'Verification ping' }),
  });
  assert.equal(dmOk.status, 201);

  // Attempt DM to temp user (NOT connected) -> 403
  const tempUserId = (reg.json.data as { user: { id: string } }).user.id;
  const dmBlocked = await jsonReq('/api/messages', {
    method: 'POST',
    cookie: presenterCookie,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipientId: tempUserId, content: 'Should be blocked' }),
  });
  assert.equal(dmBlocked.status, 403, 'Expected 403 when messaging non-connected user');

  // 6. Home feed filters & isDemo
  const postsConnections = await jsonReq('/api/posts?filter=connections', { cookie: presenterCookie });
  assert.equal(postsConnections.status, 200);
  const connItems = (postsConnections.json.data as { items: Array<{ isDemo?: boolean }> }).items;
  assert.ok(connItems.length >= 1, 'Expected connections-filtered posts');
  assert.ok(connItems.every((p) => p.isDemo === true), 'Expected demo posts to carry isDemo=true');

  // 7. Learn feed: free courses first by default
  const learn = await jsonReq('/api/learn/feed?filter=courses', { cookie: presenterCookie });
  assert.equal(learn.status, 200);
  const courseItems = (learn.json.data as { feed: Array<{ isFree: boolean; isDemo?: boolean }> }).feed;
  assert.ok(courseItems.length >= 4, 'Expected at least 4 courses');
  assert.equal(courseItems[0].isFree, true, 'Expected free course first');
  assert.equal(courseItems[1].isFree, true, 'Expected second free course before paid courses');

  console.log('PRESENTATION_TESTS_PASSED: all 7 suites verified!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
