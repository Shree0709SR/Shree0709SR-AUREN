'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Zap, Send, Sparkles, Users, FileText, Search, ChevronRight, Loader2 } from 'lucide-react';
import { mockUsers } from '@/lib/mockData';
import styles from './AIAssistant.module.css';

type AIMode = 'home' | 'match' | 'summary' | 'ask';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

const aiResponses: Record<string, string> = {
  default: "I found 3 great matches for your skills! Priya Nair teaches React and wants Machine Learning — perfect swap. Want me to send a request?",
  match: "Based on your profile, here are your top matches:\n\n🔥 **Priya Nair** — Teaches React, wants ML. 98% match!\n⚡ **Ananya Singh** — Teaches Python + ML, wants leadership. 95% match!\n✨ **Meera Krishnan** — Teaches Figma, wants React. 92% match!\n\nShall I draft a swap request to any of them?",
  summary: "**Smart Agriculture Workspace — AI Summary**\n\n📊 Progress: 42% — On track for Jan 15 deadline\n\n✅ Completed: User research (5 farmers), PRD v1\n🔄 In Progress: AWS IoT pipeline, Dashboard UI design\n⚠️ At Risk: ML model (needs more training data by Dec 10)\n\n💡 Suggestion: Assign Ananya to gather more data from Kaggle datasets.",
  courses: "Here are free courses matching your learning goals:\n\n📚 **Python for Data Science** — Free · 94 lessons · Ananya Singh\n📚 **React Fundamentals** — Free · 32 lessons · Priya Nair\n\nBoth are top-rated. Enroll with one click!",
};

const quickActions = [
  { id: 'match', icon: <Users size={16} />, label: 'Find my matches', desc: 'AI-powered swap partner suggestions' },
  { id: 'summary', icon: <FileText size={16} />, label: 'Workspace summary', desc: 'Smart Agriculture — 42% complete' },
  { id: 'ask', icon: <Search size={16} />, label: 'Ask anything', desc: 'Search Hunar with natural language' },
];

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AIMode>('home');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleQuickAction = async (actionId: string) => {
    setMode('ask');
    const userMsg = actionId === 'match' ? 'Find me swap matches' : actionId === 'summary' ? 'Summarise my workspace' : 'Show me free courses';
    setMessages([{ role: 'user', text: userMsg }]);
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setMessages(m => [...m, { role: 'ai', text: aiResponses[actionId] ?? aiResponses.default }]);
    setLoading(false);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userInput = input;
    setInput('');
    setMode('ask');
    setMessages(m => [...m, { role: 'user', text: userInput }]);
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    const response = userInput.toLowerCase().includes('course')
      ? aiResponses.courses
      : userInput.toLowerCase().includes('match') || userInput.toLowerCase().includes('swap')
        ? aiResponses.match
        : aiResponses.default;
    setMessages(m => [...m, { role: 'ai', text: response }]);
    setLoading(false);
  };

  return (
    <>
      {/* Floating button */}
      <button
        className={`${styles.fab} ${open ? styles.fabOpen : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label="Open Hunar AI Assistant"
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
        {!open && <span className={styles.fabLabel}>Ask Hunar AI</span>}
      </button>

      {/* Drawer */}
      {open && (
        <div className={`${styles.drawer} animate-slideUp`}>
          {/* Header */}
          <div className={styles.drawerHeader}>
            <div className={styles.drawerTitle}>
              <Sparkles size={18} style={{ color: 'var(--color-saffron)' }} />
              <span>Hunar AI</span>
              <span className="badge badge-saffron">Beta</span>
            </div>
            <button className={styles.closeBtn} onClick={() => setOpen(false)}><X size={16} /></button>
          </div>

          {/* Body */}
          <div className={styles.drawerBody}>
            {mode === 'home' ? (
              <div className={styles.homeMode}>
                <div className={styles.greeting}>
                  <div className={styles.aiAvatar}><Sparkles size={20} /></div>
                  <div className={styles.greetingText}>
                    <strong>Hi! I'm your Hunar AI.</strong><br />
                    I can find swap matches, summarise your workspace, and answer questions about Hunar.
                  </div>
                </div>

                <div className={styles.quickActions}>
                  {quickActions.map(a => (
                    <button key={a.id} className={styles.quickAction} onClick={() => handleQuickAction(a.id)}>
                      <div className={styles.qaIcon}>{a.icon}</div>
                      <div>
                        <div className={styles.qaLabel}>{a.label}</div>
                        <div className={styles.qaDesc}>{a.desc}</div>
                      </div>
                      <ChevronRight size={14} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                    </button>
                  ))}
                </div>

                {/* Top matches preview */}
                <div className={styles.matchPreview}>
                  <div className={styles.matchPreviewTitle}>Top matches for you</div>
                  {mockUsers.slice(0, 3).map(u => (
                    <div key={u.id} className={styles.matchRow}>
                      <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>{u.initials}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{u.teaches[0]} ↔ {u.wants[0]}</div>
                      </div>
                      <span className="badge badge-saffron" style={{ fontSize: '10px', flexShrink: 0 }}>98%</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.chatMode}>
                <button className={styles.backBtn} onClick={() => { setMode('home'); setMessages([]); }}>
                  ← Back
                </button>
                <div className={styles.chatMessages}>
                  {messages.map((m, i) => (
                    <div key={i} className={`${styles.chatMsg} ${m.role === 'user' ? styles.chatMsgUser : styles.chatMsgAI}`}>
                      {m.role === 'ai' && (
                        <div className={styles.aiMsgIcon}><Sparkles size={12} /></div>
                      )}
                      <div
                        className={styles.chatMsgText}
                        dangerouslySetInnerHTML={{ __html: m.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>') }}
                      />
                    </div>
                  ))}
                  {loading && (
                    <div className={`${styles.chatMsg} ${styles.chatMsgAI}`}>
                      <div className={styles.aiMsgIcon}><Sparkles size={12} /></div>
                      <div className={styles.chatMsgText}>
                        <Loader2 size={16} className="animate-spin" /> Thinking…
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className={styles.drawerInput}>
            <input
              type="text"
              placeholder="Ask Hunar AI anything…"
              className={styles.aiInput}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <button className={styles.sendBtn} onClick={handleSend} disabled={!input.trim()}>
              <Send size={16} />
            </button>
          </div>

          <div className={styles.disclaimer}>
            AI responses are mock data for demo purposes only
          </div>
        </div>
      )}
    </>
  );
}
