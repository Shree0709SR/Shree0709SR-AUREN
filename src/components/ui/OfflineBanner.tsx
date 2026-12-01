'use client';

import React, { useSyncExternalStore } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import styles from './OfflineBanner.module.css';

function subscribe(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

function getSnapshot() {
  return !navigator.onLine;
}

function getServerSnapshot() {
  return false;
}

export default function OfflineBanner() {
  const offline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!offline) return null;

  return (
    <div className={styles.banner} role="status" aria-live="polite">
      <WifiOff size={15} />
      <span>
        You&apos;re offline — showing saved content where available. Changes will retry when the connection returns.
      </span>
      <button className={styles.retry} onClick={() => window.location.reload()}>
        <RefreshCw size={13} /> Retry
      </button>
    </div>
  );
}
