'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award, Bell, Briefcase, CheckCheck, Mail, MessageSquare, Settings, Trash2, Users,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiDelete, apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import { relativeTime } from '@/lib/format';
import { ROUTES } from '@/lib/utils';
import type { NotificationDTO } from '@/types/work';
import styles from './page.module.css';

const filterTabs = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'workspace_invitation', label: 'Invitations' },
  { id: 'task_assigned', label: 'Tasks' },
  { id: 'mention', label: 'Mentions' },
  { id: 'announcement', label: 'Announcements' },
];

function iconFor(type: string) {
  if (type.includes('invitation') || type.includes('join_request')) {
    return <Mail size={14} style={{ color: 'var(--color-saffron)' }} />;
  }
  if (type.includes('task') || type.includes('project')) {
    return <Briefcase size={14} style={{ color: 'var(--color-teal)' }} />;
  }
  if (type.includes('mention') || type.includes('comment')) {
    return <MessageSquare size={14} style={{ color: 'var(--color-primary)' }} />;
  }
  if (type.includes('member')) {
    return <Users size={14} style={{ color: 'var(--color-primary)' }} />;
  }
  return <Award size={14} style={{ color: 'var(--color-saffron)' }} />;
}

export default function NotificationsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await apiFetch<{ items: NotificationDTO[]; unreadCount: number }>(
        `/api/notifications?filter=${encodeURIComponent(activeFilter)}`,
      );
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [user, activeFilter]);

  useEffect(() => {
    if (user) {
      void loadNotifications();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadNotifications]);

  const markAllRead = async () => {
    try {
      await apiPost('/api/notifications/mark-all-read');
      setNotifications((ns) => ns.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      setNotice({ type: 'success', message: 'All notifications marked as read.' });
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const markRead = async (id: string) => {
    try {
      await apiPatch(`/api/notifications/${id}`, { read: true });
      setNotifications((ns) => ns.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Navigation continues cleanly
    }
  };

  const dismiss = async (id: string) => {
    try {
      await apiDelete(`/api/notifications/${id}`);
      const removed = notifications.find((n) => n.id === id);
      setNotifications((ns) => ns.filter((n) => n.id !== id));
      if (removed && !removed.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <h1 className={styles.title}>Notifications</h1>
              {unreadCount > 0 && <span className={styles.unreadCount}>{unreadCount} unread</span>}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {unreadCount > 0 && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void markAllRead()}>
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
              <Link href={ROUTES.settings} className="btn btn-ghost btn-sm">
                <Settings size={14} /> Preferences
              </Link>
            </div>
          </div>
          <div className="tabs" style={{ marginTop: 16 }}>
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-item ${activeFilter === tab.id ? 'active' : ''}`}
                onClick={() => setActiveFilter(tab.id)}
              >
                {tab.label}
                {tab.id === 'unread' && unreadCount > 0 && (
                  <span className={styles.tabBadge}>{unreadCount}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          <Notice notice={notice} onDismiss={() => setNotice(null)} />

          {!user && !authLoading ? (
            <div className={styles.empty}>
              <Bell size={42} style={{ color: 'var(--color-text-muted)', margin: '0 auto 12px' }} />
              <h3>Sign in to view notifications</h3>
              <Link href={ROUTES.login} className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Sign in</Link>
            </div>
          ) : loading ? (
            <div className="card" style={{ padding: 36, textAlign: 'center' }}>Loading notifications…</div>
          ) : notifications.length === 0 ? (
            <div className={styles.empty}>
              <Bell size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 16px' }} />
              <h3>All caught up!</h3>
              <p>No notifications in this category.</p>
            </div>
          ) : (
            <div className={styles.list}>
              {notifications.map((notif) => (
                <Link
                  key={notif.id}
                  href={notif.href || ROUTES.work}
                  className={`${styles.notifCard} ${!notif.read ? styles.notifUnread : ''}`}
                  onClick={() => { if (!notif.read) void markRead(notif.id); }}
                >
                  {!notif.read && <div className={styles.unreadDot} />}
                  <div className={styles.notifAvatar}>
                    <div className="avatar avatar-md" style={{ background: 'var(--color-primary-subtle)', color: 'var(--color-primary)', fontWeight: 700 }}>
                      {iconFor(notif.type)}
                    </div>
                  </div>
                  <div className={styles.notifContent}>
                    <div className={styles.notifTitle}>{notif.title}</div>
                    <div className={styles.notifBody}>{notif.body}</div>
                    <div className={styles.notifTime}>{relativeTime(notif.createdAt)}</div>
                  </div>
                  <button
                    type="button"
                    className={styles.dismissBtn}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void dismiss(notif.id);
                    }}
                    aria-label="Delete notification"
                  >
                    <Trash2 size={14} />
                  </button>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
