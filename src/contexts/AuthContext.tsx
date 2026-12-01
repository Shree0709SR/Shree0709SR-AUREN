'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'personal' | 'educator' | 'company_admin' | 'advertiser';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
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
  login: (email: string, password: string) => Promise<void>;
  loginAsDemo: (role: 'student' | 'educator' | 'company' | 'advertiser') => void;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  switchContext: (role: UserRole) => void;
  currentContext: UserRole;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  intent?: string;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const demoAccounts: Record<string, AuthUser> = {
  student: {
    id: 'demo-student',
    name: 'Arjun Sharma',
    email: 'arjun@demo.hunar.in',
    avatar: undefined,
    headline: 'CS Student at IIT Delhi | Learning React & ML',
    city: 'New Delhi',
    role: 'personal',
    swapCredits: 3,
    profileStrength: 72,
    isVerified: false,
    isDemo: true,
    contexts: [{ type: 'personal', label: 'Personal' }],
    onboardingComplete: true,
    intent: 'learn',
  },
  educator: {
    id: 'demo-educator',
    name: 'Priya Nair',
    email: 'priya@demo.hunar.in',
    avatar: undefined,
    headline: 'Full-Stack Engineer & Educator | 5+ yrs teaching',
    city: 'Bangalore',
    role: 'educator',
    swapCredits: 12,
    profileStrength: 94,
    isVerified: true,
    isDemo: true,
    contexts: [
      { type: 'personal', label: 'Personal' },
      { type: 'educator', label: 'Educator' },
    ],
    onboardingComplete: true,
    intent: 'teach',
  },
  company: {
    id: 'demo-company',
    name: 'Rahul Mehta',
    email: 'rahul@agritech.demo.hunar.in',
    avatar: undefined,
    headline: 'Product Lead @ AgriTech Innovations',
    city: 'Pune',
    role: 'company_admin',
    swapCredits: 0,
    profileStrength: 88,
    isVerified: true,
    isDemo: true,
    contexts: [
      { type: 'personal', label: 'Personal' },
      { type: 'company_admin', label: 'Company: AgriTech Innovations' },
    ],
    onboardingComplete: true,
    intent: 'work',
  },
  advertiser: {
    id: 'demo-advertiser',
    name: 'Sunita Kapoor',
    email: 'sunita@edutech.demo.hunar.in',
    avatar: undefined,
    headline: 'Marketing Head @ EduTech Solutions',
    city: 'Mumbai',
    role: 'advertiser',
    swapCredits: 0,
    profileStrength: 90,
    isVerified: true,
    isDemo: true,
    contexts: [
      { type: 'personal', label: 'Personal' },
      { type: 'advertiser', label: 'Business: EduTech Solutions' },
    ],
    onboardingComplete: true,
    intent: 'business',
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentContext, setCurrentContext] = useState<UserRole>('personal');

  useEffect(() => {
    let parsed: AuthUser | null = null;
    const stored = sessionStorage.getItem('hunar-user');
    if (stored) {
      try {
        parsed = JSON.parse(stored) as AuthUser;
      } catch {
        sessionStorage.removeItem('hunar-user');
      }
    }
    const timeout = window.setTimeout(() => {
      if (parsed) {
        setUser(parsed);
        setCurrentContext(parsed.role);
      }
      setIsLoading(false);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const persistUser = (u: AuthUser) => {
    sessionStorage.setItem('hunar-user', JSON.stringify(u));
    setUser(u);
    setCurrentContext(u.role);
  };

  const login = async (email: string, password: string) => {
    void password;
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1000)); // Simulate API
    const mockUser: AuthUser = {
      id: 'user-1',
      name: 'You',
      email,
      headline: 'New to Hunar',
      city: 'India',
      role: 'personal',
      swapCredits: 0,
      profileStrength: 25,
      isVerified: false,
      isDemo: false,
      contexts: [{ type: 'personal', label: 'Personal' }],
      onboardingComplete: false,
    };
    persistUser(mockUser);
    setIsLoading(false);
  };

  const loginAsDemo = (role: 'student' | 'educator' | 'company' | 'advertiser') => {
    const demoUser = demoAccounts[role];
    persistUser(demoUser);
  };

  const register = async (data: RegisterData) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1200)); // Simulate API
    const newUser: AuthUser = {
      id: `user-${Date.now()}`,
      name: data.name,
      email: data.email,
      role: 'personal',
      swapCredits: 0,
      profileStrength: 15,
      isVerified: false,
      isDemo: false,
      contexts: [{ type: 'personal', label: 'Personal' }],
      onboardingComplete: false,
      intent: data.intent,
    };
    persistUser(newUser);
    setIsLoading(false);
  };

  const logout = () => {
    sessionStorage.removeItem('hunar-user');
    setUser(null);
    setCurrentContext('personal');
  };

  const updateUser = (updates: Partial<AuthUser>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    persistUser(updated);
  };

  const switchContext = (role: UserRole) => {
    setCurrentContext(role);
    if (user) {
      const updated = { ...user, role };
      persistUser(updated);
    }
  };

  return (
    <AuthContext.Provider value={{
      user, isLoading, login, loginAsDemo, register, logout,
      updateUser, switchContext, currentContext,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
