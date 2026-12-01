export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatDate(value?: string | Date | null, withTime = false): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(date);
}

export function relativeTime(value?: string | Date | null): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export const taskStatusLabel: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  under_review: 'In Review',
  completed: 'Done',
  blocked: 'Blocked',
};

export const taskStatusColor: Record<string, string> = {
  todo: 'var(--color-text-muted)',
  in_progress: 'var(--color-saffron)',
  under_review: 'var(--color-primary)',
  completed: 'var(--color-teal)',
  blocked: 'var(--color-red)',
};

export const priorityColor: Record<string, string> = {
  low: 'var(--color-teal)',
  medium: 'var(--color-saffron)',
  high: 'var(--color-red)',
  urgent: 'var(--color-red)',
};

export const stageStatusLabel: Record<string, string> = {
  pending: 'Upcoming',
  in_progress: 'In progress',
  completed: 'Complete',
};

export const stageStatusColor: Record<string, string> = {
  pending: 'var(--color-border-strong)',
  in_progress: 'var(--color-saffron)',
  completed: 'var(--color-teal)',
};
