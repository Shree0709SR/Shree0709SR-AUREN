import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import UserModel from '@/server/models/User';
import SessionModel from '@/server/models/Session';
import { connectToDatabase } from '@/server/db/connection';
import { errors } from '@/server/http';
import { authUserDTO } from '@/server/serialize';

export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'hunar_session';
const SESSION_DAYS = Number(process.env.SESSION_TTL_DAYS || '7') || 7;

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error('SESSION_SECRET is not configured. Copy .env.example to .env.local and set it.');
  }
  return value;
}

export function hashToken(token: string): string {
  return createHmac('sha256', secret()).update(token).digest('hex');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function readToken(req: NextRequest): string | null {
  return req.cookies.get(SESSION_COOKIE)?.value ?? null;
}

export interface AuthContext {
  userId: string;
  user: ReturnType<typeof authUserDTO>;
}

/** Resolves the current user from an opaque, database-backed session cookie. */
export async function getAuthContext(req: NextRequest): Promise<AuthContext | null> {
  const token = readToken(req);
  if (!token) return null;
  await connectToDatabase();
  const session = await SessionModel.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;
  const user = await UserModel.findById(session.userId).lean();
  if (!user) return null;
  return {
    userId: String(user._id),
    user: authUserDTO(user),
  };
}

export async function requireUser(req: NextRequest): Promise<AuthContext> {
  const auth = await getAuthContext(req);
  if (!auth) throw errors.unauthorized();
  return auth;
}

export async function createSession(res: NextResponse, userId: string): Promise<NextResponse> {
  await connectToDatabase();
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await SessionModel.create({ userId, tokenHash: hashToken(token), expiresAt });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
  return res;
}

export async function destroySession(req: NextRequest, res: NextResponse): Promise<NextResponse> {
  const token = readToken(req);
  if (token) {
    await connectToDatabase();
    await SessionModel.deleteOne({ tokenHash: hashToken(token) });
  }
  res.cookies.set({ name: SESSION_COOKIE, value: '', path: '/', maxAge: 0 });
  return res;
}

/** Compare a user-supplied invitation token without leaking timing information. */
export function tokensMatch(a: string, b: string): boolean {
  const left = sha256(a);
  const right = sha256(b);
  return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}
