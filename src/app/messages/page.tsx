'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Send, Users, Lock, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import styles from './messages.module.css';

interface PeerSummary {
  id: string;
  name: string;
  headline?: string;
  city?: string;
  avatar?: string;
  isDemo?: boolean;
}

interface ConversationSummary {
  peer: PeerSummary;
  lastMessage: {
    id: string;
    content: string;
    senderId: string;
    createdAt: string;
  } | null;
  unreadCount: number;
}

interface MessageItem {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string>('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadConversations = useCallback(async (peerId?: string) => {
    try {
      const qs = peerId ? `?peerId=${encodeURIComponent(peerId)}` : '';
      const res = await apiFetch<{
        conversations: ConversationSummary[];
        messages: MessageItem[];
        selectedPeerId: string | null;
      }>(`/api/messages${qs}`);
      const data = res.data;

      setConversations(data.conversations);
      const nextPeerId = peerId || data.selectedPeerId || data.conversations[0]?.peer.id || '';
      if (nextPeerId && !peerId) {
        setSelectedPeerId(nextPeerId);
        const threadRes = await apiFetch<{
          conversations: ConversationSummary[];
          messages: MessageItem[];
        }>(`/api/messages?peerId=${encodeURIComponent(nextPeerId)}`);
        setConversations(threadRes.data.conversations);
        setMessages(threadRes.data.messages);
      } else {
        setMessages(data.messages);
      }
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const initialPeer = params.get('peerId') || undefined;
    if (initialPeer) setSelectedPeerId(initialPeer);
    void loadConversations(initialPeer);
  }, [user, loadConversations]);

  const handleSelectPeer = async (peerId: string) => {
    setSelectedPeerId(peerId);
    setError('');
    await loadConversations(peerId);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || !selectedPeerId || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await apiPost<{ message: MessageItem }>('/api/messages', {
        recipientId: selectedPeerId,
        content: input.trim(),
      });
      setMessages((prev) => [...prev, res.data.message]);
      setInput('');
      void loadConversations(selectedPeerId);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const selectedPeer = conversations.find((c) => c.peer.id === selectedPeerId)?.peer;

  return (
    <AuthGuard title="Sign in to access Messages" description="Direct messaging is strictly private to signed-in Growly mutual connections.">
      <AppShell>
      <div className={styles.page}>
        <div className={styles.sidebar}>
          <div className={styles.sideHeader}>
            <h1 className={styles.title}>Messages</h1>
            <span className={styles.badge}>Connections only</span>
          </div>

          {loading ? (
            <div style={{ padding: 16, opacity: 0.7, fontSize: '0.9rem' }}>Loading connections...</div>
          ) : conversations.length === 0 ? (
            <div style={{ padding: 16, fontSize: '0.88rem', color: 'var(--text-secondary, #64748b)' }}>
              <Users size={18} style={{ marginBottom: 6 }} />
              <p style={{ margin: 0 }}>
                No mutual connections yet. Following someone lets you see their public/follower posts, while accepted connections unlock direct messaging.
              </p>
            </div>
          ) : (
            <div className={styles.threadList}>
              {conversations.map((conv) => (
                <button
                  key={conv.peer.id}
                  type="button"
                  onClick={() => handleSelectPeer(conv.peer.id)}
                  className={`${styles.threadItem} ${conv.peer.id === selectedPeerId ? styles.active : ''}`}
                >
                  <div className={styles.avatar}>
                    {conv.peer.avatar ? (
                      <img src={conv.peer.avatar} alt={conv.peer.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      conv.peer.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className={styles.threadInfo}>
                    <div className={styles.threadName}>
                      {conv.peer.name}
                      {conv.peer.isDemo && (
                        <span style={{ marginLeft: 6, fontSize: '0.7rem', padding: '1px 5px', borderRadius: 6, background: 'rgba(245,158,11,0.16)', color: '#b45309', fontWeight: 700 }}>
                          ★ DEMO
                        </span>
                      )}
                    </div>
                    <div className={styles.threadPreview}>
                      {conv.lastMessage ? conv.lastMessage.content : conv.peer.headline || 'Connected on Growly'}
                    </div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className={styles.unreadDot}>{conv.unreadCount}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.chatArea}>
          {selectedPeer ? (
            <>
              <div className={styles.chatHeader}>
                <div>
                  <div className={styles.chatName}>
                    {selectedPeer.name}
                    {selectedPeer.isDemo && (
                      <span style={{ marginLeft: 8, fontSize: '0.72rem', padding: '2px 6px', borderRadius: 6, background: 'rgba(245,158,11,0.16)', color: '#b45309', fontWeight: 700 }}>
                        ★ DEMO
                      </span>
                    )}
                  </div>
                  <div className={styles.chatSub}>{selectedPeer.headline || 'Mutual Connection'}</div>
                </div>
                <span style={{ fontSize: '0.78rem', opacity: 0.75, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Lock size={13} /> Mutual connection verified
                </span>
              </div>

              {error && (
                <div style={{ padding: '8px 16px', background: 'rgba(239,68,68,0.12)', color: '#dc2626', fontSize: '0.85rem' }}>
                  {error}
                </div>
              )}

              <div className={styles.messageList}>
                {messages.length === 0 ? (
                  <div style={{ margin: 'auto', textAlign: 'center', opacity: 0.7, fontSize: '0.9rem' }}>
                    <Sparkles size={20} style={{ marginBottom: 6 }} />
                    <div>Start a conversation with {selectedPeer.name}</div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.senderId === user?.id;
                    return (
                      <div key={m.id} className={`${styles.msgRow} ${isMe ? styles.mine : ''}`}>
                        <div className={styles.bubble}>
                          <div>{m.content}</div>
                          <div className={styles.time}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className={styles.inputBar}>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Message ${selectedPeer.name}...`}
                  className={styles.input}
                />
                <button type="submit" className={styles.sendBtn} disabled={sending || !input.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : (
            <div style={{ margin: 'auto', textAlign: 'center', padding: 24, opacity: 0.75 }}>
              {error ? (
                <p style={{ color: '#dc2626' }}>{error}</p>
              ) : (
                <p>Select a mutual connection from the left to start messaging.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </AppShell>
    </AuthGuard>
  );
}
