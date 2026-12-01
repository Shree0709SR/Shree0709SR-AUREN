'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import styles from './Notice.module.css';

export interface NoticeState {
  type: 'success' | 'error';
  message: string;
}

interface NoticeProps {
  notice: NoticeState | null;
  onDismiss: () => void;
}

export default function Notice({ notice, onDismiss }: NoticeProps) {
  if (!notice) return null;
  const Icon = notice.type === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={`${styles.notice} ${notice.type === 'error' ? styles.error : styles.success}`} role="status">
      <Icon size={16} />
      <span style={{ flex: 1 }}>{notice.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss message">
        <X size={14} />
      </button>
    </div>
  );
}
