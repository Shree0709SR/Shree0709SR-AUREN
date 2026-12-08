'use client';

import React from 'react';

export function DemoBadge({ show = true, label = '★ DEMO' }: { show?: boolean; label?: string }) {
  if (!show) return null;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: '0.68rem',
        fontWeight: 700,
        letterSpacing: '0.03em',
        padding: '2px 7px',
        borderRadius: 999,
        background: 'var(--color-saffron-subtle)',
        color: 'var(--color-saffron-text, #b45309)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        verticalAlign: 'middle',
      }}
      title="Demo presentation record"
    >
      {label}
    </span>
  );
}
