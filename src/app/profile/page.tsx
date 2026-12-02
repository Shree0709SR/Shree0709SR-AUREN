'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/utils';

export default function MyProfileRedirectPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (user) {
      router.replace(ROUTES.profile(user.id));
    } else {
      router.replace(ROUTES.login);
    }
  }, [user, isLoading, router]);

  return null;
}
