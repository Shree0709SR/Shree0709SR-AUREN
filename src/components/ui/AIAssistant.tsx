'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Check, Copy, Loader2, MessageSquare, Plus, RotateCcw, Send, Sparkles, Trash2, X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { apiDelete, apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import type { AIContextSection, AIConversationDTO, AIMessageDTO } from '@/types/platform';
import styles from './AIAssistant.module.css';

function detectSection(pathname: string | null): { section: AIContextSection; contextId?: string } {
  if (!pathname) return { section: 'home' };
  if (pathname.startsWith('/learn/host')) return { section: 'hosting' };
  if (pathname.startsWith('/learn')) return { section: 'learning' };
  if (pathname.startsWith('/skills')) return { section: 'skills' };
  if (pathname.startsWith('/work/')) {
    const id = pathname.split('/')[2];
    return { section: 'workspace', contextId: id };
  }
  if (pathname.startsWith('/work')) return { section: 'workspace' };
  return { section: 'home' };
}

const sectionPrompts: Record<AIContextSection, Array<{ label: string; prompt: string }>> = {
  home: [
    { label: 'Suggest a learning path', prompt: 'Based on my profile, suggest a practical 4-week learning path.' },
    { label: 'Profile improvement tips', prompt: 'How can I make my Growly profile stronger for connections and swaps?' },
  ],
  learning: [
    { label: 'Recommend events & courses', prompt: 'What webinars or courses should I explore next based on my goals?' },
    { label: 'Explain a concept', prompt: 'Explain event-driven architecture simply with a real-world example.' },
  ],
  hosting: [
    { label: 'Draft webinar description', prompt: 'Write a compelling webinar title, description, learning objectives, and 45-minute agenda.' },
    { label: 'Create course outline', prompt: 'Design a 4-module course outline with lessons and a capstone project.' },
  ],
  skills: [
    { label: 'Recommend skills to swap', prompt: 'Which complementary skills pair well with my current skills for a swap?' },
    { label: 'Prep for swap session', prompt: 'Give me a 30-minute teaching structure for my next 1-on-1 skill swap session.' },
  ],
  workspace: [
    { label: 'Suggest project milestones', prompt: 'Break down my current workspace project into clear milestones and tasks.' },
    { label: 'Summarize workspace', prompt: 'Summarize the current tasks and discussions in this workspace and suggest next priorities.' },
  ],
};

function renderInlineText(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx} className={styles.inlineCode}>{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAIContent({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {segments.map((seg, i) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const code = seg.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
          return (
            <pre key={i} className={styles.codeBlock}>
              <code>{code}</code>
            </pre>
          );
        }
        const lines = seg.split('\n');
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {lines.map((line, li) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={li} style={{ height: 4 }} />;
              if (/^[-*]\s+/.test(trimmed)) {
                return (
                  <div key={li} style={{ display: 'flex', gap: 6, paddingLeft: 4 }}>
                    <span aria-hidden>•</span>
                    <span>{renderInlineText(trimmed.replace(/^[-*]\s+/, ''))}</span>
                  </div>
                );
              }
              return <div key={li}>{renderInlineText(line)}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function AIAssistant() {
  const { user } = useAuth();
  const pathname = usePathname();
  const { section, contextId } = detectSection(pathname);

  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<AIConversationDTO[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessageDTO[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await apiFetch<{ items: AIConversationDTO[] }>('/api/ai/conversations');
      setConversations(data.items);
    } catch {
      // Ignore silent load errors until opened
    }
  }, [user]);

  useEffect(() => {
    if (open && user) {
      void loadConversations();
    }
  }, [open, user, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const openConversation = async (id: string) => {
    setErrorText(null);
    setActiveConvId(id);
    try {
      const { data } = await apiFetch<{ messages: AIMessageDTO[] }>(`/api/ai/conversations/${id}`);
      setMessages(data.messages);
    } catch (err) {
      setErrorText(errorMessage(err));
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      await apiDelete(`/api/ai/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err) {
      setErrorText(errorMessage(err));
    }
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || !user) return;
    setErrorText(null);
    setFailedPrompt(null);
    setInput('');
    setLoading(true);

    const optimisticId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        conversationId: activeConvId ?? 'new',
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      const { data } = await apiPost<{
        conversation: AIConversationDTO;
        userMessage: AIMessageDTO;
        assistantMessage: AIMessageDTO;
      }>('/api/ai/chat', {
        conversationId: activeConvId ?? undefined,
        prompt: trimmed,
        section,
        contextId,
      });

      setActiveConvId(data.conversation.id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        data.userMessage,
        data.assistantMessage,
      ]);
      await loadConversations();
    } catch (err) {
      setErrorText(errorMessage(err));
      setFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <>
      <button
        className={`${styles.fab} ${open ? styles.fabOpen : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Growly AI Assistant"
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
        {!open && <span className={styles.fabLabel}>Ask Growly AI</span>}
      </button>

      {open && (
        <div className={`${styles.drawer} animate-slideUp`}>
          <div className={styles.drawerHeader}>
            <div className={styles.drawerTitle}>
              <Sparkles size={18} style={{ color: 'var(--color-saffron)' }} />
              <span>Growly AI</span>
              <span className="badge badge-saffron">{section}</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {user && (
                <button
                  type="button"
                  className={styles.closeBtn}
                  title="New conversation"
                  onClick={() => { setActiveConvId(null); setMessages([]); setErrorText(null); }}
                >
                  <Plus size={15} />
                </button>
              )}
              <button type="button" className={styles.closeBtn} onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </div>

          {!user ? (
            <div className={styles.drawerBody} style={{ textAlign: 'center', paddingTop: 32 }}>
              <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Sign in to use the Gemini-powered Growly AI Assistant and save conversation history.
              </p>
            </div>
          ) : (
            <>
              {conversations.length > 0 && (
                <div className={styles.convStrip}>
                  {conversations.slice(0, 6).map((conv) => (
                    <div key={conv.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: activeConvId === conv.id ? 'var(--color-primary-subtle)' : 'var(--color-bg-secondary)', borderRadius: 999, padding: '4px 9px', fontSize: 11, flexShrink: 0, border: '1px solid var(--color-border)' }}>
                      <button
                        type="button"
                        onClick={() => void openConversation(conv.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600, maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center' }}
                      >
                        <MessageSquare size={10} style={{ marginRight: 4, flexShrink: 0 }} />
                        {conv.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteConversation(conv.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', display: 'flex' }}
                        title="Delete conversation"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className={styles.drawerBody}>
                {messages.length === 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                      Context-aware Gemini assistant for <strong>{section}</strong>. Choose a prompt or ask anything:
                    </p>
                    {sectionPrompts[section].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ justifyContent: 'flex-start', textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '9px 12px' }}
                        onClick={() => void sendPrompt(item.prompt)}
                      >
                        <Sparkles size={13} style={{ flexShrink: 0 }} /> {item.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className={styles.messagesStack}>
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={msg.role === 'user' ? styles.msgUser : styles.msgAi}
                      >
                        {msg.role === 'assistant' ? (
                          <FormattedAIContent content={msg.content} />
                        ) : (
                          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                        )}
                        {msg.role === 'assistant' && (
                          <div className={styles.msgMeta}>
                            <span>{msg.model ?? 'Gemini'}</span>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.content)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              {copiedId === msg.id ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {loading && (
                      <div className={styles.msgAi} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Loader2 size={14} className="animate-spin" /> Thinking…
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}

                {errorText && (
                  <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--color-red-subtle)', color: 'var(--color-red-text)', fontSize: 12 }}>
                    <div>{errorText}</div>
                    {failedPrompt && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ marginTop: 6 }}
                        onClick={() => void sendPrompt(failedPrompt)}
                      >
                        <RotateCcw size={12} /> Retry
                      </button>
                    )}
                  </div>
                )}
              </div>

              <form
                className={styles.drawerFooter}
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPrompt(input);
                }}
              >
                <input
                  type="text"
                  className={styles.input}
                  placeholder={`Ask Growly AI (${section})…`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: '999px', width: 38, height: 38, padding: 0, flexShrink: 0 }}
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                >
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
