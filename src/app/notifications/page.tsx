'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bell, Zap, MessageSquare, Award, Briefcase, Users,
  CheckCheck, Settings, Filter, Calendar, BookOpen, Star
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockUsers } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type NotifType = 'swap' | 'message' | 'achievement' | 'task' | 'event' | 'follow' | 'review' | 'system';

interface Notification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  avatar?: string;
  initials?: string;
  link: string;
  badge?: string;
}

const allNotifications: Notification[] = [
  {
    id: 'n1', type: 'swap', title: 'Swap request received',
    body: 'Priya Nair wants to swap React for Machine Learning — she offers 1 hour of React hooks.',
    time: '2 minutes ago', read: false, initials: 'PN', link: ROUTES.skillSwaps, badge: '⚡'
  },
  {
    id: 'n2', type: 'message', title: 'New message from Meera Krishnan',
    body: 'That sounds great! When are you free for a Figma session this weekend?',
    time: '15 minutes ago', read: false, initials: 'MK', link: ROUTES.messages, badge: '💬'
  },
  {
    id: 'n3', type: 'achievement', title: 'You earned a new badge! 🎉',
    body: 'Congratulations — you just completed your 10th skill swap session. Badge: "Swap Enthusiast" unlocked!',
    time: '1 hour ago', read: false, initials: '🏆', link: ROUTES.skills, badge: '🏅'
  },
  {
    id: 'n4', type: 'review', title: 'Arjun Sharma left you a review',
    body: '"Amazing teacher. Very patient, structured session, and shared resources after. Best swap I\'ve done on Hunar." — ⭐⭐⭐⭐⭐',
    time: '3 hours ago', read: false, initials: 'AS', link: ROUTES.profile('u1'), badge: '⭐'
  },
  {
    id: 'n5', type: 'event', title: 'Your webinar starts in 30 minutes',
    body: 'React 19 Deep Dive is going live at 6:00 PM IST. 158 people are registered. Get your screen ready!',
    time: '30 minutes ago', read: true, initials: '🎤', link: ROUTES.talks, badge: '🔴'
  },
  {
    id: 'n6', type: 'follow', title: 'Rahul Mehta is now following you',
    body: 'Rahul Mehta followed your Hunar profile. Connect back and explore a possible swap!',
    time: '5 hours ago', read: true, initials: 'RM', link: ROUTES.profile('u4'), badge: '👤'
  },
  {
    id: 'n7', type: 'task', title: 'Task assigned to you',
    body: 'Rahul Mehta assigned you "Build React frontend for farmer dashboard" in Smart Agriculture workspace. Due Dec 12.',
    time: '1 day ago', read: true, initials: 'RM', link: ROUTES.work, badge: '✅'
  },
  {
    id: 'n8', type: 'swap', title: 'Swap request accepted! 🎉',
    body: 'Ananya Singh accepted your swap request. Your session is confirmed for Sat, Dec 7 at 3:00 PM IST.',
    time: '1 day ago', read: true, initials: 'AS', link: ROUTES.session('s1'), badge: '✓'
  },
  {
    id: 'n9', type: 'event', title: 'Registered: Figma Masterclass',
    body: 'You\'re registered for Meera\'s Figma Masterclass on Sat, Dec 7 at 10:00 AM. Only 18 seats remaining.',
    time: '2 days ago', read: true, initials: 'MK', link: ROUTES.talks, badge: '📅'
  },
  {
    id: 'n10', type: 'achievement', title: 'Course progress — 35% done',
    body: 'You\'re 35% through "Complete React & TypeScript Bootcamp". Next: Chapter 4 — Advanced Hooks.',
    time: '2 days ago', read: true, initials: '📚', link: ROUTES.courses, badge: '📚'
  },
  {
    id: 'n11', type: 'system', title: 'Your profile is 72% complete',
    body: 'Add your work experience and portfolio to reach 90% and unlock the Verified badge.',
    time: '3 days ago', read: true, initials: 'H', link: ROUTES.skills, badge: '📊'
  },
  {
    id: 'n12', type: 'swap', title: 'Session reminder — tomorrow',
    body: 'Your swap session with Vikram Patel is tomorrow at 7:00 PM IST. Topic: AWS S3 basics. Join 5 mins early.',
    time: '3 days ago', read: true, initials: 'VP', link: ROUTES.session('s2'), badge: '⏰'
  },
];

const typeIcons: Record<NotifType, React.ReactNode> = {
  swap:        <Zap size={14} style={{ color: 'var(--color-saffron)' }} />,
  message:     <MessageSquare size={14} style={{ color: 'var(--color-primary)' }} />,
  achievement: <Award size={14} style={{ color: 'var(--color-saffron)' }} />,
  task:        <Briefcase size={14} style={{ color: 'var(--color-teal)' }} />,
  event:       <Calendar size={14} style={{ color: 'var(--color-red)' }} />,
  follow:      <Users size={14} style={{ color: 'var(--color-primary)' }} />,
  review:      <Star size={14} style={{ color: 'var(--color-saffron)' }} />,
  system:      <Bell size={14} style={{ color: 'var(--color-text-muted)' }} />,
};

const typeBadgeClass: Record<NotifType, string> = {
  swap: 'badge-saffron', message: 'badge-primary', achievement: 'badge-saffron',
  task: 'badge-teal', event: 'badge-red', follow: 'badge-primary',
  review: 'badge-saffron', system: 'badge-neutral',
};

const filterTabs = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'swap', label: 'Swaps' },
  { id: 'message', label: 'Messages' },
  { id: 'event', label: 'Events' },
  { id: 'achievement', label: 'Achievements' },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(allNotifications);
  const [activeFilter, setActiveFilter] = useState('all');

  const unreadCount = notifications.filter(n => !n.read).length;

  const filtered = notifications.filter(n => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'unread') return !n.read;
    return n.type === activeFilter;
  });

  const markAllRead = () => setNotifications(ns => ns.map(n => ({ ...n, read: true })));
  const markRead = (id: string) => setNotifications(ns => ns.map(n => n.id === id ? { ...n, read: true } : n));
  const dismiss = (id: string) => setNotifications(ns => ns.filter(n => n.id !== id));

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <h1 className={styles.title}>Notifications</h1>
              {unreadCount > 0 && (
                <span className={styles.unreadCount}>{unreadCount} unread</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {unreadCount > 0 && (
                <button className="btn btn-outline btn-sm" onClick={markAllRead}>
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
              <Link href={ROUTES.settings} className="btn btn-ghost btn-sm">
                <Settings size={14} /> Preferences
              </Link>
            </div>
          </div>
          <div className="tabs" style={{ marginTop: 16 }}>
            {filterTabs.map(tab => (
              <button
                key={tab.id}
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
          {filtered.length === 0 ? (
            <div className={styles.empty}>
              <Bell size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 16px' }} />
              <h3>All caught up!</h3>
              <p>No notifications in this category.</p>
            </div>
          ) : (
            <div className={styles.list}>
              {filtered.map(notif => (
                <Link
                  key={notif.id}
                  href={notif.link}
                  className={`${styles.notifCard} ${!notif.read ? styles.notifUnread : ''}`}
                  onClick={() => markRead(notif.id)}
                >
                  {/* Unread dot */}
                  {!notif.read && <div className={styles.unreadDot} />}

                  {/* Avatar / emoji */}
                  <div className={styles.notifAvatar}>
                    {notif.initials && notif.initials.length <= 2 && notif.initials.match(/[A-Z]/) ? (
                      <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>
                        {notif.initials}
                      </div>
                    ) : (
                      <div className={styles.notifEmoji}>{notif.initials}</div>
                    )}
                    <div className={`${styles.notifTypeIcon} badge ${typeBadgeClass[notif.type]}`}>
                      {typeIcons[notif.type]}
                    </div>
                  </div>

                  {/* Content */}
                  <div className={styles.notifContent}>
                    <div className={styles.notifTitle}>{notif.title}</div>
                    <div className={styles.notifBody}>{notif.body}</div>
                    <div className={styles.notifTime}>{notif.time}</div>

                    {/* Action buttons for key notification types */}
                    {notif.type === 'swap' && !notif.read && (
                      <div className={styles.notifActions} onClick={e => e.preventDefault()}>
                        <button className="btn btn-primary btn-sm" onClick={() => markRead(notif.id)}>
                          <Zap size={12} /> Accept swap
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => markRead(notif.id)}>
                          Decline
                        </button>
                      </div>
                    )}
                    {notif.type === 'follow' && !notif.read && (
                      <div className={styles.notifActions} onClick={e => e.preventDefault()}>
                        <button className="btn btn-primary btn-sm" onClick={() => markRead(notif.id)}>
                          Follow back
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Dismiss */}
                  <button
                    className={styles.dismissBtn}
                    onClick={e => { e.preventDefault(); dismiss(notif.id); }}
                    aria-label="Dismiss"
                  >
                    ✕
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
