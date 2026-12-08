// ── Utility functions ────────────────────────────────────────

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function formatNumber(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

export function formatPrice(amount: number, currency = '₹'): string {
  if (amount === 0) return 'Free';
  return `${currency}${amount.toLocaleString('en-IN')}`;
}

export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN');
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + '…';
}

export function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function getSafeRedirectPath(nextParam: string | null | undefined, fallback = ROUTES.home): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  return trimmed;
}

export const ROUTES = {
  home: '/home',
  landing: '/',
  login: '/auth/login',
  register: '/auth/register',
  onboarding: '/auth/onboarding',
  skills: '/skills',
  skillSwaps: '/skills/swaps',
  learn: '/learn',
  talks: '/learn/talks',
  courses: '/learn/courses',
  work: '/work',
  business: '/business',
  demo: '/demo',
  messages: '/messages',
  notifications: '/notifications',
  settings: '/settings',
  admin: '/admin',
  profile: (username: string) => `/skills/${username}`,
  session: (id: string) => `/skills/session/${id}`,
  workspace: (id: string) => `/work/${id}`,
  course: (id: string) => `/learn/courses/${id}`,
  talk: (id: string) => `/learn/talks/${id}`,
};
