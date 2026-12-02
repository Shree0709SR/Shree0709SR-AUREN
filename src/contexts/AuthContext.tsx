'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiFetch, apiPatch, apiPost } from '@/lib/apiClient';

export type UserRole = 'personal' | 'educator' | 'company_admin' | 'advertiser';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  phoneCountryCode?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  avatar?: string;
  headline?: string;
  city?: string;
  role: UserRole;
  swapCredits: number;
  profileStrength: number;
  isVerified: boolean;
  isDemo: boolean;
  contexts: { type: UserRole; label: string }[];
  onboardingComplete: boolean;
  intent?: string; // "What brings you here?" answer
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginAsDemo: (role: 'student' | 'educator' | 'company' | 'advertiser') => Promise<AuthUser>;
  register: (data: RegisterData) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  switchContext: (role: UserRole) => void;
  currentContext: UserRole;
}

export interface RegisterData {
  name: string;
  email: string;
  countryCode?: string;
  phone?: string;
  password: string;
  intent?: string;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const demoRoleMap: Record<'student' | 'educator' | 'company' | 'advertiser', UserRole> = {
  student: 'personal',
  educator: 'educator',
  company: 'company_admin',
  advertiser: 'advertiser',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentContext, setCurrentContext] = useState<UserRole>('personal');

  const refreshUser = async (): Promise<AuthUser | null> => {
    try {
      const { data } = await apiFetch<{ user: AuthUser | null }>('/api/auth/me');
      setUser(data.user);
      if (data.user) {
        setCurrentContext(data.user.role);
      }
      return data.user;
    } catch {
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    refreshUser().finally(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await apiPost<{ user: AuthUser }>('/api/auth/login', { email, password });
    setUser(data.user);
    setCurrentContext(data.user.role);
    return data.user;
  };

  const loginAsDemo = async (
    role: 'student' | 'educator' | 'company' | 'advertiser',
  ): Promise<AuthUser> => {
    const mappedRole = demoRoleMap[role];
    const { data } = await apiPost<{ user: AuthUser }>('/api/auth/demo', { role: mappedRole });
    setUser(data.user);
    setCurrentContext(data.user.role);
    return data.user;
  };

  const register = async (payload: RegisterData): Promise<AuthUser> => {
    const { data } = await apiPost<{ user: AuthUser }>('/api/auth/register', payload);
    setUser(data.user);
    setCurrentContext(data.user.role);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiPost('/api/auth/logout');
    } finally {
      setUser(null);
      setCurrentContext('personal');
    }
  };

  const updateUser = async (updates: Partial<AuthUser>) => {
    if (!user) return;
    const allowedPayload: Record<string, unknown> = {};
    if (updates.name !== undefined) allowedPayload.name = updates.name;
    if (updates.headline !== undefined) allowedPayload.headline = updates.headline;
    if (updates.city !== undefined) allowedPayload.city = updates.city;
    if (updates.avatar !== undefined) allowedPayload.avatar = updates.avatar;
    if (updates.intent !== undefined) allowedPayload.intent = updates.intent;
    if (updates.onboardingComplete !== undefined) {
      allowedPayload.onboardingComplete = updates.onboardingComplete;
    }

    if (Object.keys(allowedPayload).length > 0) {
      const { data } = await apiPatch<{ user: AuthUser }>('/api/me', allowedPayload);
      setUser(data.user);
      setCurrentContext(data.user.role);
      return;
    }
    setUser({ ...user, ...updates });
  };

  const switchContext = (role: UserRole) => {
    setCurrentContext(role);
    if (user) {
      setUser({ ...user, role });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        loginAsDemo,
        register,
        logout,
        updateUser,
        refreshUser,
        switchContext,
        currentContext,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
