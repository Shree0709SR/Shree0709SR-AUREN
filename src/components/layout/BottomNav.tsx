'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Zap, Plus, BookOpen, Briefcase } from 'lucide-react';
import { ROUTES } from '@/lib/utils';
import styles from './BottomNav.module.css';

const navItems = [
  { href: ROUTES.home, label: 'Home', Icon: Home },
  { href: ROUTES.skills, label: 'Skills', Icon: Zap },
  { href: '#create', label: 'Create', Icon: Plus, isCreate: true },
  { href: ROUTES.learn, label: 'Learn', Icon: BookOpen },
  { href: ROUTES.work, label: 'Work', Icon: Briefcase },
];

interface BottomNavProps {
  onCreateClick?: () => void;
}

export default function BottomNav({ onCreateClick }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className={styles.bottomNav} aria-label="Mobile navigation">
      {navItems.map(({ href, label, Icon, isCreate }) => {
        const isActive = !isCreate && pathname?.startsWith(href) && href !== '/';
        if (isCreate) {
          return (
            <button
              key={label}
              className={styles.createBtn}
              onClick={onCreateClick}
              aria-label="Create"
            >
              <div className={styles.createInner}>
                <Icon size={22} />
              </div>
              <span className={styles.label}>{label}</span>
            </button>
          );
        }
        return (
          <Link
            key={href}
            href={href}
            className={`${styles.navItem} ${isActive ? styles.active : ''}`}
            aria-label={label}
          >
            <Icon size={22} />
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
