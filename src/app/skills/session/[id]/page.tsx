'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Mic, MicOff, Video, VideoOff, ScreenShare, ScreenShareOff,
  MessageSquare, Hand, Smile, Settings, PhoneOff, ChevronRight,
  X, Maximize2, Users, Edit3, Star, Zap, ChevronLeft, Award,
  Volume2, Circle, StopCircle
} from 'lucide-react';
import { mockUsers } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type SessionPhase = 'lobby' | 'session' | 'rating';

const reactions = ['👏', '❤️', '😮', '😂', '🙌', '🔥'];

function LobbyScreen({ onJoin }: { onJoin: () => void }) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [bgBlur, setBgBlur] = useState(false);
  const [micDevice, setMicDevice] = useState('Default Microphone');
  const [camDevice, setCamDevice] = useState('Default Camera');

  return (
    <div className={styles.lobby}>
      <div className={styles.lobbyCard}>
        <div className={styles.lobbyHeader}>
          <Link href={ROUTES.skills} className="btn btn-ghost btn-sm">
            <ChevronLeft size={16} /> Back to Skills
          </Link>
          <div className={styles.sessionInfo}>
            <span className="badge badge-primary">React → Figma Swap</span>
            <span className={styles.sessionWith}>with {mockUsers[2].name}</span>
          </div>
          <div />
        </div>

        <div className={styles.lobbyBody}>
          {/* Camera preview */}
          <div className={styles.cameraPreview}>
            {camOn ? (
              <div className={styles.cameraFeed}>
                <div className={styles.cameraPlaceholder}>
                  <div className="avatar avatar-2xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '40px' }}>
                    YO
                  </div>
                  <div className={styles.cameraLabel}>Camera preview</div>
                </div>
              </div>
            ) : (
              <div className={styles.cameraOff}>
                <VideoOff size={40} style={{ color: 'var(--color-text-muted)' }} />
                <span>Camera is off</span>
              </div>
            )}

            {/* Device controls */}
            <div className={styles.previewControls}>
              <button
                className={`${styles.previewCtrl} ${!micOn ? styles.previewCtrlOff : ''}`}
                onClick={() => setMicOn(m => !m)}
                title={micOn ? 'Mute microphone' : 'Unmute microphone'}
              >
                {micOn ? <Mic size={20} /> : <MicOff size={20} />}
              </button>
              <button
                className={`${styles.previewCtrl} ${!camOn ? styles.previewCtrlOff : ''}`}
                onClick={() => setCamOn(c => !c)}
                title={camOn ? 'Turn off camera' : 'Turn on camera'}
              >
                {camOn ? <Video size={20} /> : <VideoOff size={20} />}
              </button>
              <button
                className={`${styles.previewCtrl} ${bgBlur ? styles.previewCtrlActive : ''}`}
                onClick={() => setBgBlur(b => !b)}
                title="Toggle background blur"
              >
                ✦
              </button>
            </div>
          </div>

          {/* Settings panel */}
          <div className={styles.lobbySettings}>
            <h2 className={styles.lobbyTitle}>Ready to join?</h2>
            <div className={styles.sessionMeta}>
              <div className={styles.sessionMetaRow}>
                <span>📅</span> Mon, Dec 2, 2026
              </div>
              <div className={styles.sessionMetaRow}>
                <span>🕐</span> 6:00 PM IST · 60 minutes
              </div>
              <div className={styles.sessionMetaRow}>
                <Zap size={14} style={{ color: 'var(--color-saffron)' }} /> React hooks → Figma basics
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Microphone</label>
              <select className="form-input" value={micDevice} onChange={e => setMicDevice(e.target.value)}>
                <option>Default Microphone</option>
                <option>Headset Microphone</option>
                <option>Built-in Microphone</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Camera</label>
              <select className="form-input" value={camDevice} onChange={e => setCamDevice(e.target.value)}>
                <option>Default Camera</option>
                <option>Built-in Webcam</option>
              </select>
            </div>

            <button className="btn btn-primary btn-full btn-lg" onClick={onJoin}>
              <Video size={18} /> Join session room
            </button>
            <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 10 }}>
              End-to-end encrypted · Session recording requires consent
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SessionRoom({ onEnd }: { onEnd: () => void }) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [timer, setTimer] = useState(0);
  const [chatMsg, setChatMsg] = useState('');
  const [messages, setMessages] = useState([
    { from: mockUsers[2].name, text: 'Hi! Ready to start? 😊', time: '6:00 PM' },
    { from: 'You', text: 'Yes! Super excited to learn Figma today.', time: '6:00 PM' },
    { from: mockUsers[2].name, text: 'Let me share my screen with the Figma file.', time: '6:01 PM' },
  ]);
  const [notes, setNotes] = useState('## Session Notes\n\nReact → Figma Swap with Meera\n\n### Key takeaways:\n- Auto-layout in Figma is similar to Flexbox\n- Components vs. Variants\n\n### To-do:\n- Practice auto-layout on a card\n');

  useEffect(() => {
    const interval = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const sendMessage = () => {
    if (!chatMsg.trim()) return;
    setMessages(m => [...m, { from: 'You', text: chatMsg, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) }]);
    setChatMsg('');
  };

  return (
    <div className={styles.sessionRoom}>
      {/* Top bar */}
      <div className={styles.sessionTopBar}>
        <div className={styles.sessionTopLeft}>
          <Link href={ROUTES.skills} className={styles.sessionLogo}>Hunar</Link>
          <span className="badge badge-live">● LIVE</span>
          <span className={styles.sessionTimer}>{formatTimer(timer)}</span>
        </div>
        <div className={styles.sessionTopCenter}>
          <span className={styles.sessionTitle}>React ↔ Figma Swap · {mockUsers[2].name}</span>
        </div>
        <div className={styles.sessionTopRight}>
          {recording && <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--color-red)', fontSize: '12px', fontWeight: 700 }}><Circle size={10} fill="currentColor" /> REC</span>}
          <button
            className={`${styles.sessionTopBtn} ${recording ? styles.sessionTopBtnActive : ''}`}
            onClick={() => setRecording(r => !r)}
            title="Toggle recording"
          >
            {recording ? <StopCircle size={16} /> : <Circle size={16} />} {recording ? 'Stop' : 'Record'}
          </button>
          <button className={styles.sessionTopBtn} title="Participants"><Users size={16} /> 2</button>
          <button className={styles.sessionTopBtn} title="Settings"><Settings size={16} /></button>
        </div>
      </div>

      {/* Main area */}
      <div className={styles.sessionMain}>
        {/* Video grid */}
        <div className={`${styles.videoArea} ${(showChat || showNotes) ? styles.videoAreaSplit : ''}`}>
          {/* Remote video */}
          <div className={styles.remoteVideo}>
            <div className={styles.videoFeed}>
              <div className="avatar avatar-2xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '40px' }}>
                MK
              </div>
            </div>
            <div className={styles.videoLabel}>
              {mockUsers[2].name}
              <span className={styles.micIndicator}><Mic size={12} /></span>
            </div>
          </div>

          {/* Local video (picture-in-picture) */}
          <div className={styles.localVideo}>
            {camOn ? (
              <div className={styles.localVideoFeed}>
                <div className="avatar avatar-lg" style={{ background: 'var(--color-saffron)', color: 'white', fontWeight: 800, fontSize: '20px' }}>YO</div>
              </div>
            ) : (
              <div className={styles.localVideoOff}><VideoOff size={20} /></div>
            )}
            <div className={styles.localVideoLabel}>You {!micOn && '🔇'}</div>
          </div>

          {/* Hand raised indicator */}
          {handRaised && (
            <div className={styles.handRaisedBadge}>✋ You raised your hand</div>
          )}

          {/* Reaction popup */}
          {showReactions && (
            <div className={styles.reactionPicker}>
              {reactions.map(r => (
                <button key={r} className={styles.reactionBtn} onClick={() => setShowReactions(false)}>
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Side panel */}
        {(showChat || showNotes) && (
          <div className={styles.sidePanel}>
            <div className={styles.sidePanelTabs}>
              <button className={`${styles.sidePanelTab} ${showChat ? styles.sidePanelTabActive : ''}`} onClick={() => { setShowChat(true); setShowNotes(false); }}>
                <MessageSquare size={15} /> Chat
              </button>
              <button className={`${styles.sidePanelTab} ${showNotes ? styles.sidePanelTabActive : ''}`} onClick={() => { setShowNotes(true); setShowChat(false); }}>
                <Edit3 size={15} /> Notes
              </button>
              <button className={styles.sidePanelClose} onClick={() => { setShowChat(false); setShowNotes(false); }}>
                <X size={15} />
              </button>
            </div>

            {showChat && (
              <div className={styles.chatPanel}>
                <div className={styles.chatMessages}>
                  {messages.map((m, i) => (
                    <div key={i} className={`${styles.chatMsg} ${m.from === 'You' ? styles.chatMsgMe : ''}`}>
                      <div className={styles.chatMsgFrom}>{m.from} · {m.time}</div>
                      <div className={styles.chatMsgText}>{m.text}</div>
                    </div>
                  ))}
                </div>
                <div className={styles.chatInput}>
                  <input
                    type="text"
                    placeholder="Message…"
                    className="form-input"
                    value={chatMsg}
                    onChange={e => setChatMsg(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    style={{ flex: 1, fontSize: '13px', padding: '8px 12px' }}
                  />
                  <button className="btn btn-primary btn-sm" onClick={sendMessage}>Send</button>
                </div>
              </div>
            )}

            {showNotes && (
              <div className={styles.notesPanel}>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 8, padding: '0 16px' }}>Shared notes — both see these</div>
                <textarea
                  className={styles.notesArea}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div className={styles.controls}>
        <div className={styles.controlsLeft}>
          <button
            className={`${styles.ctrl} ${!micOn ? styles.ctrlOff : ''}`}
            onClick={() => setMicOn(m => !m)}
          >
            {micOn ? <Mic size={20} /> : <MicOff size={20} />}
            <span>{micOn ? 'Mute' : 'Unmute'}</span>
          </button>
          <button
            className={`${styles.ctrl} ${!camOn ? styles.ctrlOff : ''}`}
            onClick={() => setCamOn(c => !c)}
          >
            {camOn ? <Video size={20} /> : <VideoOff size={20} />}
            <span>{camOn ? 'Video' : 'Start video'}</span>
          </button>
          <button
            className={`${styles.ctrl} ${sharing ? styles.ctrlActive : ''}`}
            onClick={() => setSharing(s => !s)}
          >
            {sharing ? <ScreenShareOff size={20} /> : <ScreenShare size={20} />}
            <span>{sharing ? 'Stop share' : 'Share screen'}</span>
          </button>
        </div>

        <div className={styles.controlsCenter}>
          <button
            className={`${styles.ctrl} ${showChat ? styles.ctrlActive : ''}`}
            onClick={() => { setShowChat(c => !c); setShowNotes(false); }}
          >
            <MessageSquare size={20} />
            <span>Chat</span>
          </button>
          <button
            className={`${styles.ctrl} ${showNotes ? styles.ctrlActive : ''}`}
            onClick={() => { setShowNotes(n => !n); setShowChat(false); }}
          >
            <Edit3 size={20} />
            <span>Notes</span>
          </button>
          <button
            className={`${styles.ctrl} ${handRaised ? styles.ctrlActive : ''}`}
            onClick={() => setHandRaised(h => !h)}
          >
            <Hand size={20} />
            <span>Raise hand</span>
          </button>
          <button
            className={`${styles.ctrl} ${showReactions ? styles.ctrlActive : ''}`}
            onClick={() => setShowReactions(r => !r)}
          >
            <Smile size={20} />
            <span>React</span>
          </button>
        </div>

        <div className={styles.controlsRight}>
          <button className={`${styles.ctrl} ${styles.ctrlEnd}`} onClick={onEnd}>
            <PhoneOff size={20} />
            <span>End session</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function RatingScreen({ onDone }: { onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className={styles.ratingDone}>
        <div className={styles.celebrationIcon}>🎉</div>
        <h2>Swap complete!</h2>
        <p>You earned <strong>1 Hunar credit</strong> for this session.</p>
        <div className={styles.creditBadge}>
          <Zap size={16} style={{ color: 'var(--color-saffron)' }} />
          +1 credit added to your wallet
        </div>
        <div className={styles.ratingDoneActions}>
          <Link href={ROUTES.skills} className="btn btn-primary">Back to Skills</Link>
          <Link href={ROUTES.skills} className="btn btn-outline">View swap history</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.ratingScreen}>
      <div className={styles.ratingCard}>
        <div className={styles.ratingHeader}>
          <Award size={40} style={{ color: 'var(--color-saffron)' }} />
          <h2>Session complete!</h2>
          <p>How was your swap with {mockUsers[2].name}?</p>
        </div>

        {/* Partner */}
        <div className={styles.ratingPartner}>
          <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '28px' }}>MK</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '16px' }}>{mockUsers[2].name}</div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Taught: Figma basics · 60 min</div>
          </div>
        </div>

        {/* Stars */}
        <div className={styles.starRating}>
          <div style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginBottom: 12 }}>Rate this session</div>
          <div className={styles.stars}>
            {[1, 2, 3, 4, 5].map(s => (
              <button
                key={s}
                className={styles.starBtn}
                onMouseEnter={() => setHoverRating(s)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(s)}
              >
                <Star
                  size={40}
                  fill={(hoverRating || rating) >= s ? 'var(--color-saffron)' : 'none'}
                  stroke={(hoverRating || rating) >= s ? 'var(--color-saffron)' : 'var(--color-border)'}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <div className={styles.ratingLabel}>
              {['', 'Needs improvement', 'Fair', 'Good', 'Great!', 'Excellent! 🌟'][rating]}
            </div>
          )}
        </div>

        {/* Feedback */}
        <div className="form-group">
          <label className="form-label">Leave a review <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>(optional)</span></label>
          <textarea
            className="form-input"
            rows={3}
            placeholder="What did you love? What could be better?"
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            style={{ resize: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button
            className="btn btn-primary btn-full"
            disabled={rating === 0}
            onClick={() => setSubmitted(true)}
          >
            <Star size={16} /> Submit rating
          </button>
          <button className="btn btn-ghost" onClick={onDone}>Skip</button>
        </div>
      </div>
    </div>
  );
}

export default function SessionPage() {
  const [phase, setPhase] = useState<SessionPhase>('lobby');

  return (
    <div className={styles.page}>
      {phase === 'lobby' && <LobbyScreen onJoin={() => setPhase('session')} />}
      {phase === 'session' && <SessionRoom onEnd={() => setPhase('rating')} />}
      {phase === 'rating' && <RatingScreen onDone={() => setPhase('lobby')} />}
    </div>
  );
}
