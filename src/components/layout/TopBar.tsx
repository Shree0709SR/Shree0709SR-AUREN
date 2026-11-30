'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search, Bell, MessageSquare, Plus, Sun, Moon, ChevronDown,
  Zap, LogOut, Settings, User, Shield, Briefcase, Menu, X
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ROUTES } from '@/lib/utils';
import styles from './TopBar.module.css';

const navLinks = [
  { href: ROUTES.home, label: 'Home' },
  { href: ROUTES.skills, label: 'Skills' },
  { href: ROUTES.learn, label: 'Learn' },
  { href: ROUTES.work, label: 'Work' },
];

export default function TopBar() {
  const { user, logout, switchContext } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = () => {
    logout();
    router.push(ROUTES.landing);
  };

  const contextLabel = user?.contexts.find(c => c.type === user.role)?.label ?? 'Personal';

  return (
    <header className={styles.topbar}>
      <div className={styles.inner}>
        {/* Logo */}
        <Link href={user ? ROUTES.home : ROUTES.landing} className={styles.logo}>
          <div className={styles.logoMark}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path d="M14 4C8.48 4 4 8.48 4 14s4.48 10 10 10 10-4.48 10-10S19.52 4 14 4z" fill="#3B3F9E" opacity="0.15"/>
              <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="8" cy="18" r="2.5" fill="#3B3F9E"/>
              <circle cx="20" cy="10" r="2.5" fill="#F28C28"/>
            </svg>
          </div>
          <span className={styles.logoText}>Hunar</span>
        </Link>

        {/* Search */}
        <div className={`${styles.searchWrap} ${showSearch ? styles.searchOpen : ''}`}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="search"
            placeholder="Search people, skills, courses, events…"
            className={styles.searchInput}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Mobile search toggle */}
        <button
          className={`${styles.iconBtn} hide-desktop`}
          onClick={() => setShowSearch(s => !s)}
          aria-label="Search"
        >
          {showSearch ? <X size={20} /> : <Search size={20} />}
        </button>

        {/* Nav links (desktop) */}
        <nav className={`${styles.nav} hide-mobile`}>
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.navLink} ${pathname?.startsWith(link.href) && link.href !== '/' ? styles.navActive : ''}`}
            >
              {link.label}
            </Link>
          ))}
          {user?.role === 'advertiser' && (
            <Link
              href={ROUTES.business}
              className={`${styles.navLink} ${pathname?.startsWith(ROUTES.business) ? styles.navActive : ''}`}
            >
              Business
            </Link>
          )}
        </nav>

        {/* Right actions */}
        <div className={styles.actions}>
          {user ? (
            <>
              {/* Context switcher */}
              {user.contexts.length > 1 && (
                <div className={`${styles.contextWrap} hide-mobile`}>
                  <button
                    className={styles.contextBtn}
                    onClick={() => setShowContextMenu(s => !s)}
                  >
                    <span className={styles.contextLabel}>{contextLabel}</span>
                    <ChevronDown size={14} />
                  </button>
                  {showContextMenu && (
                    <div className={styles.dropdown}>
                      {user.contexts.map(ctx => (
                        <button
                          key={ctx.type}
                          className={`${styles.dropdownItem} ${user.role === ctx.type ? styles.dropdownActive : ''}`}
                          onClick={() => { switchContext(ctx.type); setShowContextMenu(false); }}
                        >
                          {ctx.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Icons */}
              <Link href={ROUTES.messages} className={styles.iconBtn} aria-label="Messages">
                <MessageSquare size={20} />
                <span className={styles.notifDot} />
              </Link>
              <Link href={ROUTES.notifications} className={styles.iconBtn} aria-label="Notifications">
                <Bell size={20} />
                <span className={styles.notifDot} />
              </Link>

              {/* Create button */}
              <button
                className={`${styles.createBtn} hide-mobile`}
                onClick={() => router.push(ROUTES.skills + '/swaps')}
              >
                <Plus size={16} />
                Create
              </button>

              {/* Theme toggle */}
              <button className={styles.iconBtn} onClick={toggleTheme} aria-label="Toggle theme">
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>

              {/* Profile menu */}
              <div className={styles.profileWrap}>
                <button
                  className={styles.avatarBtn}
                  onClick={() => setShowProfileMenu(s => !s)}
                  aria-label="Profile menu"
                >
                  <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontSize: '12px', fontWeight: 700 }}>
                    {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                  </div>
                </button>
                {showProfileMenu && (
                  <div className={styles.dropdown} style={{ right: 0, minWidth: 220 }}>
                    <div className={styles.dropdownHeader}>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{user.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{user.email}</div>
                      {user.isDemo && <span className="badge badge-saffron" style={{ marginTop: 4 }}>Demo Account</span>}
                    </div>
                    <div className={styles.dropdownDivider} />
                    <Link href={`/skills/${user.id}`} className={styles.dropdownItem} onClick={() => setShowProfileMenu(false)}>
                      <User size={15} /> My Profile
                    </Link>
                    <Link href="/settings" className={styles.dropdownItem} onClick={() => setShowProfileMenu(false)}>
                      <Settings size={15} /> Settings
                    </Link>
                    {user.role === 'personal' && (
                      <Link href={ROUTES.business} className={styles.dropdownItem} onClick={() => setShowProfileMenu(false)}>
                        <Briefcase size={15} /> Hunar Business
                      </Link>
                    )}
                    <Link href={ROUTES.demo} className={styles.dropdownItem} onClick={() => setShowProfileMenu(false)}>
                      <Zap size={15} /> Demo Hub
                    </Link>
                    <div className={styles.dropdownDivider} />
                    <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={handleLogout}>
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <button className={styles.iconBtn} onClick={toggleTheme} aria-label="Toggle theme">
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>
              <Link href={ROUTES.login} className="btn btn-outline btn-sm hide-mobile">Sign in</Link>
              <Link href={ROUTES.register} className="btn btn-primary btn-sm">Get started</Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile search bar (expanded) */}
      {showSearch && (
        <div className={`${styles.mobileSearch} hide-desktop`}>
          <Search size={16} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
          <input
            autoFocus
            type="search"
            placeholder="Search people, skills, courses…"
            className={styles.searchInput}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      )}
    </header>
  );
}
