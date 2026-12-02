'use client';

import React from 'react';
import Link from 'next/link';
import { User } from 'lucide-react';
import { ROUTES } from '@/lib/utils';

interface UserAvatarProps {
  userId?: string;
  name?: string;
  avatar?: string | null;
  size?: number;
  linkToProfile?: boolean;
  className?: string;
}

export function UserAvatar({
  userId,
  name = 'User',
  avatar,
  size = 36,
  linkToProfile = true,
  className = '',
}: UserAvatarProps) {
  const cleanAvatar = avatar && avatar.trim() ? avatar.trim() : '';
  const inner = (
    <span
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: cleanAvatar ? 'var(--color-bg-subtle, #eef2ff)' : 'var(--color-primary, #3B3F9E)',
        color: '#ffffff',
        flexShrink: 0,
        border: '1px solid rgba(15, 23, 42, 0.08)',
      }}
      title={name}
    >
      {cleanAvatar ? (
        <img
          src={cleanAvatar}
          alt={name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <User size={Math.max(14, Math.round(size * 0.52))} strokeWidth={2.1} aria-hidden="true" />
      )}
    </span>
  );

  if (linkToProfile && userId) {
    return (
      <Link
        href={ROUTES.profile(userId)}
        aria-label={`View ${name}'s profile`}
        style={{ display: 'inline-flex', textDecoration: 'none', flexShrink: 0 }}
      >
        {inner}
      </Link>
    );
  }
  return inner;
}
