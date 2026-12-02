import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextResponse, type NextRequest } from 'next/server';
import { createSession } from '@/server/auth/session';
import { connectToDatabase } from '@/server/db/connection';
import UserModel from '@/server/models/User';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/$/, '');
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const storedState = request.cookies.get('auren_oauth_state')?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=google_state_invalid`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=google_not_configured`);
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${baseUrl}/auth/login?error=google_token_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/auth/login?error=google_token_failed`);
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(`${baseUrl}/auth/login?error=google_profile_failed`);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
      email_verified?: boolean;
    };

    if (!profile.email || !profile.sub) {
      return NextResponse.redirect(`${baseUrl}/auth/login?error=google_email_missing`);
    }

    const email = profile.email.toLowerCase();
    await connectToDatabase();
    let user = await UserModel.findOne({ $or: [{ googleId: profile.sub }, { email }] });

    if (!user) {
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      user = await UserModel.create({
        name: profile.name || email.split('@')[0],
        email,
        googleId: profile.sub,
        avatar: profile.picture,
        isVerified: Boolean(profile.email_verified),
        passwordHash: randomPasswordHash,
        role: 'personal',
        onboardingComplete: false,
      });
    } else {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = profile.sub;
        dirty = true;
      }
      if (!user.avatar && profile.picture) {
        user.avatar = profile.picture;
        dirty = true;
      }
      if (!user.isVerified && profile.email_verified) {
        user.isVerified = true;
        dirty = true;
      }
      if (dirty) await user.save();
    }

    const destination = user.onboardingComplete ? '/home' : '/onboarding';
    const response = NextResponse.redirect(`${baseUrl}${destination}`);
    response.cookies.delete('auren_oauth_state');
    return createSession(response, String(user._id));
  } catch {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=google_auth_failed`);
  }
}
