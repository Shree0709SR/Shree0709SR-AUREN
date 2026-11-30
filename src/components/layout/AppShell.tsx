'use client';

import React, { useState } from 'react';
import TopBar from '@/components/layout/TopBar';
import BottomNav from '@/components/layout/BottomNav';
import AIAssistant from '@/components/ui/AIAssistant';
import styles from './AppShell.module.css';


interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const [showCreateSheet, setShowCreateSheet] = useState(false);

  return (
    <div className={styles.shell}>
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
