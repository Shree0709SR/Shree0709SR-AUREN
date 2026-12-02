'use client';

import React, { useEffect, useState } from 'react';
import TopBar from '@/components/layout/TopBar';
import BottomNav from '@/components/layout/BottomNav';
import AIAssistant from '@/components/ui/AIAssistant';
import styles from './AppShell.module.css';


interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/demo-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.data?.demoMode) {
          setDemoMode(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.shell}>
      {demoMode && (
        <div
          style={{
            background: 'linear-gradient(90deg, #78350f, #b45309)',
            color: '#fef3c7',
            fontSize: '0.76rem',
            fontWeight: 600,
            textAlign: 'center',
            padding: '5px 12px',
            letterSpacing: '0.02em',
            zIndex: 60,
          }}
        >
          DEMO ENVIRONMENT — Academic Presentation Mode · External emails &amp; paid charges disabled · Demo records marked ★ DEMO
        </div>
      )}
      <TopBar />
      <main className={styles.main}>{children}</main>
      <BottomNav onCreateClick={() => setShowCreateSheet(true)} />
      <AIAssistant />

      {showCreateSheet && (
        <div className={styles.sheetOverlay} onClick={() => setShowCreateSheet(false)}>
          <div className={styles.sheet} onClick={e => e.stopPropagation()}>
            <div className={styles.sheetHandle} />
            <div className={styles.sheetTitle}>Create</div>
            {[
              { emoji: '📝', label: 'Post', desc: 'Share an update or question' },
              { emoji: '🔄', label: 'Offer a skill', desc: 'Tell people what you can teach' },
              { emoji: '🎤', label: 'Create webinar', desc: 'Host a live session' },
              { emoji: '✅', label: 'Create task', desc: 'Add a task to your workspace' },
              { emoji: '📹', label: 'Start a video room', desc: 'Begin a quick video session' },
            ].map(item => (
              <button key={item.label} className={styles.sheetItem} onClick={() => setShowCreateSheet(false)}>
                <span className={styles.sheetItemEmoji}>{item.emoji}</span>
                <div>
                  <div className={styles.sheetItemLabel}>{item.label}</div>
                  <div className={styles.sheetItemDesc}>{item.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AppShell;
