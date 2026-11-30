'use client';

import React, { useState } from 'react';
import { Search, Edit, MoreHorizontal, Paperclip, Smile, Send, Video, Phone, Info } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockUsers } from '@/lib/mockData';
import styles from './page.module.css';

const conversations = mockUsers.slice(0, 7).map((u, i) => ({
  id: u.id,
  user: u,
  lastMsg: [
    'That sounds great! When are you free?',
    'Thanks for the session yesterday 🙏',
    'Can we schedule a React session?',
    'I reviewed your design — looks amazing',
    'The swap request is accepted!',
    'Happy to teach ML basics. Free this weekend?',
    'Looking forward to our session on Friday!',
  ][i],
  time: ['2m', '15m', '1h', '3h', 'yesterday', 'Mon', 'Mon'][i],
  unread: [3, 0, 1, 0, 0, 2, 0][i],
}));

export default function MessagesPage() {
  const [activeConv, setActiveConv] = useState(conversations[0]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { from: 'them', text: 'Hi! Saw you teach React — want to swap for Figma?', time: '2:00 PM' },
    { from: 'me', text: 'Yes! That would be perfect. I\'ve been wanting to learn Figma.', time: '2:03 PM' },
    { from: 'them', text: 'Great! I can do 1 hour of Figma basics for 1 hour of React hooks. Sound good?', time: '2:04 PM' },
    { from: 'me', text: 'Perfect deal. Let\'s do it. When are you free this weekend?', time: '2:05 PM' },
    { from: 'them', text: 'That sounds great! When are you free?', time: '2:30 PM' },
  ]);

  const sendMessage = () => {
    if (!message.trim()) return;
    setMessages(m => [...m, { from: 'me', text: message, time: 'just now' }]);
    setMessage('');
  };

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Sidebar */}
        <div className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <h1 className={styles.sidebarTitle}>Messages</h1>
            <button className={styles.composeBtn}><Edit size={16} /></button>
          </div>
          <div className={styles.sidebarSearch}>
            <Search size={15} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
            <input
              type="search"
              placeholder="Search messages…"
              className={styles.sidebarSearchInput}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className={styles.convList}>
            {conversations
              .filter(c => !search || c.user.name.toLowerCase().includes(search.toLowerCase()))
              .map(conv => (
                <button
                  key={conv.id}
                  className={`${styles.convItem} ${activeConv.id === conv.id ? styles.convActive : ''}`}
                  onClick={() => setActiveConv(conv)}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>
                      {conv.user.initials}
                    </div>
                    {conv.user.online && <div className={styles.convOnline} />}
                  </div>
                  <div className={styles.convInfo}>
                    <div className={styles.convName}>{conv.user.name}</div>
                    <div className={styles.convLast}>{conv.lastMsg}</div>
                  </div>
                  <div className={styles.convMeta}>
                    <div className={styles.convTime}>{conv.time}</div>
                    {conv.unread > 0 && (
                      <div className={styles.convBadge}>{conv.unread}</div>
                    )}
                  </div>
                </button>
              ))}
          </div>
        </div>

        {/* Chat area */}
        <div className={styles.chatArea}>
          {/* Chat header */}
          <div className={styles.chatHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ position: 'relative' }}>
                <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700 }}>
                  {activeConv.user.initials}
                </div>
                {activeConv.user.online && <div className={styles.convOnline} />}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text)' }}>{activeConv.user.name}</div>
                <div style={{ fontSize: '12px', color: activeConv.user.online ? 'var(--color-teal)' : 'var(--color-text-muted)' }}>
                  {activeConv.user.online ? '● Online' : 'Last seen recently'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className={styles.headerIcon}><Phone size={18} /></button>
              <button className={styles.headerIcon}><Video size={18} /></button>
              <button className={styles.headerIcon}><Info size={18} /></button>
            </div>
          </div>

          {/* Swap context banner */}
          <div className={styles.swapBanner}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: '14px' }}>⚡</span>
              <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                <strong>Active swap:</strong> You teach React · {activeConv.user.name} teaches Figma
              </span>
            </div>
            <button className="btn btn-primary btn-sm">View swap</button>
          </div>

          {/* Messages */}
          <div className={styles.messages}>
            <div className={styles.dateDivider}>Today</div>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`${styles.msgRow} ${msg.from === 'me' ? styles.msgRowMe : ''}`}
              >
                {msg.from !== 'me' && (
                  <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>
                    {activeConv.user.initials}
                  </div>
                )}
                <div className={`${styles.msgBubble} ${msg.from === 'me' ? styles.msgBubbleMe : styles.msgBubbleThem}`}>
                  <span>{msg.text}</span>
                </div>
                <span className={styles.msgTime}>{msg.time}</span>
              </div>
            ))}
          </div>

          {/* Input */}
          <div className={styles.inputBar}>
            <button className={styles.inputIcon}><Paperclip size={18} /></button>
            <div className={styles.inputWrap}>
              <input
                type="text"
                placeholder="Type a message…"
                className={styles.input}
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
              />
              <button className={styles.emojiBtn}><Smile size={18} /></button>
            </div>
            <button
              className={`${styles.sendBtn} ${message.trim() ? styles.sendBtnActive : ''}`}
              onClick={sendMessage}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
