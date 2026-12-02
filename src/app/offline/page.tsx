'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, RefreshCw, BookOpen, Users, MessageSquare } from 'lucide-react';
import styles from './page.module.css';

export default function OfflinePage() {
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          <WifiOff size={30} />
        </div>
        <h1 className={styles.title}>You&apos;re offline</h1>
        <p className={styles.subtitle}>
          Growly needs a connection for live swaps and talks. Pages you visited recently are still
          available from your device cache.
        </p>

        <button className="btn btn-primary btn-lg btn-full" onClick={() => window.location.reload()}>
          <RefreshCw size={17} /> Try again
        </button>

        <div className={styles.links}>
          <Link href="/home" className={styles.link}>
            <BookOpen size={16} />
            <span>
              <strong>Home feed</strong>
              Saved posts load from cache
            </span>
          </Link>
          <Link href="/skills" className={styles.link}>
            <Users size={16} />
            <span>
              <strong>Skill swaps</strong>
              Browse mentors when back online
            </span>
          </Link>
          <Link href="/messages" className={styles.link}>
            <MessageSquare size={16} />
            <span>
              <strong>Messages</strong>
              Sent messages retry automatically
            </span>
          </Link>
        </div>

        <p className={styles.tip}>
          Tip: enable Data Saver in Settings → Appearance to reduce data usage on slow networks.
        </p>
      </div>
    </div>
  );
}
