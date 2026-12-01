'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Calendar, CheckCircle2, ChevronRight, Clock, Hand,
  HelpCircle, MessageSquare, Mic, MicOff, PhoneOff, Play, Radio, Send,
  Share2, ShieldCheck, Star, ThumbsUp, Users, Video, VideoOff, Volume2,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockTalkDetails, mockWebinars } from '@/lib/mockData';
import type { MockTalkDetail } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type RoomTab = 'chat' | 'qa' | 'poll';

const chatSeed = [
  { from: 'Arjun Sharma', time: '10:02', text: 'Joined from Delhi — excited for this one!' },
  { from: 'Meera Krishnan', time: '10:03', text: 'Will the recording be shared afterwards?' },
  { from: 'Vikram Patel', time: '10:04', text: 'Audio is crystal clear 👏' },
  { from: 'Ananya Singh', time: '10:05', text: 'The compiler section is exactly what I needed.' },
];

export default function TalkDetailPage() {
  const params = useParams<{ id: string }>();
  const webinar = useMemo(
    () => mockWebinars.find(w => w.id === params.id) ?? mockWebinars[0],
    [params.id],
  );
  const detail: MockTalkDetail = mockTalkDetails[webinar.id] ?? mockTalkDetails.w1;

  const [phase, setPhase] = useState<'detail' | 'room'>('detail');
  const [registered, setRegistered] = useState(webinar.isRegistered || webinar.price === 0);
  const [roomTab, setRoomTab] = useState<RoomTab>('chat');
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [reactions, setReactions] = useState<string[]>([]);
  const [messages, setMessages] = useState(chatSeed);
  const [chatMsg, setChatMsg] = useState('');
  const [questions, setQuestions] = useState(detail.questions);
  const [voted, setVoted] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [timer, setTimer] = useState(0);
  const [viewers, setViewers] = useState(webinar.viewerCount ?? 212);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== 'room') return;
    const interval = setInterval(() => {
      setTimer(t => t + 1);
      setViewers(v => v + (Math.random() > 0.6 ? 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, roomTab]);

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const sendMessage = () => {
    if (!chatMsg.trim()) return;
    setMessages(m => [...m, {
      from: 'You',
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      text: chatMsg.trim(),
    }]);
    setChatMsg('');
  };

  const askQuestion = () => {
    if (!questionText.trim()) return;
    setQuestions(q => [{
      id: `q${Date.now()}`,
      user: { id: 'you', name: 'You', initials: 'YO', headline: '', city: '', teaches: [], wants: [], level: '', rating: 0, reviews: 0, swapsDone: 0, isVerified: false },
      text: questionText.trim(),
      votes: 0,
    }, ...q]);
    setQuestionText('');
  };

  const react = (emoji: string) => {
    setReactions(r => [...r, emoji]);
    setTimeout(() => setReactions(r => r.slice(1)), 2200);
  };

  const totalPollVotes = detail.poll.options.reduce((s, o) => s + o.votes, 0) + (voted ? 1 : 0);

  if (phase === 'room') {
    return (
      <div className={styles.room}>
        {/* Room top bar */}
        <div className={styles.roomTop}>
          <div className={styles.roomTopLeft}>
            <span className={styles.roomBrand}>Hunar Talks</span>
            <span className="badge badge-live">● LIVE</span>
            <span className={styles.roomTimer}>{formatTimer(timer)}</span>
          </div>
          <div className={styles.roomTopCenter}>
            <span className={styles.roomTitle}>{webinar.title}</span>
          </div>
          <div className={styles.roomTopRight}>
            <span className={styles.roomViewers}><Users size={14} /> {viewers.toLocaleString('en-IN')} watching</span>
            <button className={styles.roomTopBtn} title="Share"><Share2 size={16} /></button>
            <button className={styles.roomLeave} onClick={() => setPhase('detail')}>
              <PhoneOff size={16} /> Leave
            </button>
          </div>
        </div>

        {/* Stage + panel */}
        <div className={styles.roomMain}>
          <div className={styles.stage}>
            <div className={styles.stageGlow} />
            <div className={styles.stageContent}>
              <div className="avatar avatar-2xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '40px' }}>
                {webinar.host.initials}
              </div>
              <div className={styles.stageName}>
                {webinar.host.name}
                {webinar.host.isVerified && <span className="verified-badge">✓</span>}
              </div>
              <div className={styles.stageRole}>{webinar.host.headline}</div>
              <span className={styles.stageLivePill}><Radio size={12} /> Broadcasting live</span>

              <div className={styles.slideCard}>
                <div className={styles.slideKicker}>{detail.agenda[1]?.time ?? '10:10'} · Now presenting</div>
                <div className={styles.slideTitle}>{detail.agenda[1]?.title ?? 'Live session'}</div>
                <div className={styles.slideLines}>
                  <span /><span /><span style={{ width: '72%' }} /><span style={{ width: '86%' }} />
                </div>
                <div className={styles.slideFooter}>Hunar Talks · {webinar.category}</div>
              </div>
            </div>

            {handRaised && <div className={styles.raisedBadge}>✋ Hand raised — the host will unmute you soon</div>}
            {reactions.length > 0 && (
              <div className={styles.reactionFloat}>
                {reactions.map((r, i) => <span key={`${r}-${i}`}>{r}</span>)}
              </div>
            )}

            <div className={styles.stageControls}>
              <button className={`${styles.stageBtn} ${!micOn ? styles.stageBtnOff : ''}`} onClick={() => setMicOn(m => !m)} title="Microphone">
                {micOn ? <Mic size={18} /> : <MicOff size={18} />}
              </button>
              <button className={`${styles.stageBtn} ${!camOn ? styles.stageBtnOff : ''}`} onClick={() => setCamOn(c => !c)} title="Camera">
                {camOn ? <Video size={18} /> : <VideoOff size={18} />}
              </button>
              <button className={`${styles.stageBtn} ${handRaised ? styles.stageBtnActive : ''}`} onClick={() => setHandRaised(h => !h)} title="Raise hand">
                <Hand size={18} />
              </button>
              <button className={styles.stageBtn} onClick={() => react('👏')} title="Clap">👏</button>
              <button className={styles.stageBtn} onClick={() => react('🔥')} title="Fire">🔥</button>
              <button className={styles.stageBtn} title="Volume"><Volume2 size={18} /></button>
            </div>
          </div>

          {/* Side panel */}
          <div className={styles.panel}>
            <div className={styles.panelTabs}>
              <button className={`${styles.panelTab} ${roomTab === 'chat' ? styles.panelTabActive : ''}`} onClick={() => setRoomTab('chat')}>
                <MessageSquare size={15} /> Chat
              </button>
              <button className={`${styles.panelTab} ${roomTab === 'qa' ? styles.panelTabActive : ''}`} onClick={() => setRoomTab('qa')}>
                <HelpCircle size={15} /> Q&A
              </button>
              <button className={`${styles.panelTab} ${roomTab === 'poll' ? styles.panelTabActive : ''}`} onClick={() => setRoomTab('poll')}>
                <CheckCircle2 size={15} /> Poll
              </button>
            </div>

            {roomTab === 'chat' && (
              <>
                <div className={styles.panelBody}>
                  {messages.map((m, i) => (
                    <div key={i} className={`${styles.chatMsg} ${m.from === 'You' ? styles.chatMsgMe : ''}`}>
                      <div className={styles.chatMeta}>{m.from} · {m.time}</div>
                      <div className={styles.chatText}>{m.text}</div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <div className={styles.panelInput}>
                  <input
                    className="form-input"
                    placeholder="Say something nice…"
                    value={chatMsg}
                    onChange={e => setChatMsg(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  />
                  <button className="btn btn-primary btn-sm" onClick={sendMessage}><Send size={14} /></button>
                </div>
              </>
            )}

            {roomTab === 'qa' && (
              <>
                <div className={styles.panelBody}>
                  <div className={styles.qaHint}>Upvote the questions you want answered first.</div>
                  {questions.map(q => (
                    <div key={q.id} className={styles.question}>
                      <button
                        className={styles.upvote}
                        onClick={() => setQuestions(list => list.map(item => item.id === q.id ? { ...item, votes: item.votes + 1 } : item))}
                      >
                        <ThumbsUp size={13} /> {q.votes}
                      </button>
                      <div>
                        <div className={styles.questionText}>{q.text}</div>
                        <div className={styles.questionBy}>
                          {q.user.name}
                          {q.answered && <span className="badge badge-teal" style={{ fontSize: '10px' }}>Answered</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className={styles.panelInput}>
                  <input
                    className="form-input"
                    placeholder="Ask the host a question…"
                    value={questionText}
                    onChange={e => setQuestionText(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && askQuestion()}
                  />
                  <button className="btn btn-primary btn-sm" onClick={askQuestion}><Send size={14} /></button>
                </div>
              </>
            )}

            {roomTab === 'poll' && (
              <div className={styles.panelBody}>
                <div className={styles.pollCard}>
                  <div className={styles.pollLabel}>Live poll</div>
                  <div className={styles.pollQuestion}>{detail.poll.question}</div>
                  {detail.poll.options.map(opt => {
                    const votes = opt.votes + (voted === opt.id ? 1 : 0);
                    const pct = Math.round((votes / totalPollVotes) * 100);
                    return (
                      <button
                        key={opt.id}
                        className={`${styles.pollOption} ${voted ? styles.pollOptionResult : ''} ${voted === opt.id ? styles.pollOptionVoted : ''}`}
                        onClick={() => !voted && setVoted(opt.id)}
                        disabled={!!voted}
                      >
                        <span className={styles.pollOptionLabel}>{opt.label}</span>
                        {voted && <span className={styles.pollPct}>{pct}%</span>}
                        {voted && <span className={styles.pollBar} style={{ width: `${pct}%` }} />}
                      </button>
                    );
                  })}
                  <div className={styles.pollMeta}>{totalPollVotes} votes · closes in 4 min</div>
                  {voted && <div className={styles.pollThanks}>✓ Thanks! Results update live.</div>}
                </div>

                <div className={styles.panelNote}>
                  <ShieldCheck size={15} />
                  This is a mock broadcast room. Live video, Q&A and polls will connect to a real streaming backend in Release 2.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Hero */}
        <div className={styles.hero}>
          <div className={styles.heroInner}>
            <Link href={ROUTES.talks} className={styles.backLink}>
              <ArrowLeft size={15} /> All talks
            </Link>
            <div className={styles.heroGrid}>
              <div>
                <div className={styles.heroBadges}>
                  {webinar.isLive && <span className="badge badge-live">🔴 LIVE NOW</span>}
                  <span className="badge badge-primary">{webinar.category}</span>
                  {webinar.price === 0 ? <span className="badge badge-teal">Free</span> : <span className="badge badge-saffron">₹{webinar.price}</span>}
                </div>
                <h1 className={styles.title}>{webinar.title}</h1>
                <p className={styles.subtitle}>{webinar.description}</p>

                <div className={styles.hostRow}>
                  <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '14px' }}>
                    {webinar.host.initials}
                  </div>
                  <div>
                    <div className={styles.hostName}>
                      {webinar.host.name}
                      {webinar.host.isVerified && <span className="verified-badge">✓</span>}
                    </div>
                    <div className={styles.hostRole}>{webinar.host.headline}</div>
                  </div>
                </div>

                <div className={styles.heroMeta}>
                  <span><Calendar size={15} /> {webinar.date}</span>
                  <span><Clock size={15} /> {webinar.time} · {webinar.duration}</span>
                  <span><Users size={15} /> {webinar.seatsLeft} of {webinar.seats} seats left</span>
                  {webinar.isLive && <span><Radio size={15} /> {viewers} watching</span>}
                </div>
              </div>

              <div className={styles.registerCard}>
                <div className={styles.registerTop}>
                  {webinar.isLive ? (
                    <div className={styles.liveThumb}>
                      <Radio size={30} />
                      <span>LIVE</span>
                    </div>
                  ) : (
                    <div className={styles.upcomingThumb}>
                      <Calendar size={28} />
                      <span>{webinar.date}</span>
                    </div>
                  )}
                </div>
                <div className={styles.registerBody}>
                  <div className={styles.registerPrice}>
                    {webinar.price === 0 ? 'Free' : `₹${webinar.price}`}
                    <span>{webinar.price === 0 ? 'No card needed' : 'One-time payment'}</span>
                  </div>
                  <div className={styles.seatBar}>
                    <div className="progress-bar">
                      <div className="progress-fill progress-saffron" style={{ width: `${100 - (webinar.seatsLeft / webinar.seats * 100)}%` }} />
                    </div>
                    <span>{Math.round(100 - (webinar.seatsLeft / webinar.seats * 100))}% filled</span>
                  </div>

                  {webinar.isLive || registered ? (
                    <button className="btn btn-primary btn-full btn-lg" onClick={() => setPhase('room')}>
                      <Play size={17} /> {webinar.isLive ? 'Join live room' : 'Enter waiting room'}
                    </button>
                  ) : (
                    <button className="btn btn-saffron btn-full btn-lg" onClick={() => setRegistered(true)}>
                      Register {webinar.price === 0 ? 'for free' : `— ₹${webinar.price}`}
                    </button>
                  )}

                  {registered && !webinar.isLive && (
                    <div className={styles.registeredNote}>✓ You&apos;re registered. We&apos;ll remind you 30 minutes before.</div>
                  )}

                  <div className={styles.registerIncludes}>
                    {[
                      'Live Q&A with the host',
                      'Session recording for 30 days',
                      webinar.price === 0 ? 'Free certificate of attendance' : 'Certificate of attendance',
                      'Downloadable slides & resources',
                    ].map(item => (
                      <div key={item}><CheckCircle2 size={14} /> {item}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className={styles.inner}>
          <div className={styles.mainCol}>
            <section className={`${styles.card} card`}>
              <h2>What you&apos;ll learn</h2>
              <div className={styles.learnGrid}>
                {detail.learnPoints.map(point => (
                  <div key={point} className={styles.learnItem}>
                    <CheckCircle2 size={17} />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className={`${styles.card} card`}>
              <h2>Agenda</h2>
              <div className={styles.agenda}>
                {detail.agenda.map((item, i) => (
                  <div key={item.time} className={styles.agendaRow}>
                    <span className={styles.agendaTime}>{item.time}</span>
                    <span className={styles.agendaDot} data-current={webinar.isLive && i === 1} />
                    <span className={styles.agendaTitle}>{item.title}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className={`${styles.card} card`}>
              <h2>Meet your host</h2>
              <div className={styles.hostCard}>
                <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '26px' }}>
                  {webinar.host.initials}
                </div>
                <div>
                  <div className={styles.hostName}>
                    {webinar.host.name}
                    {webinar.host.isVerified && <span className="verified-badge">✓</span>}
                  </div>
                  <div className={styles.hostRole}>{webinar.host.headline}</div>
                  <div className={styles.hostStats}>
                    <span><Star size={13} fill="currentColor" /> {webinar.host.rating}</span>
                    <span>{webinar.host.reviews} reviews</span>
                    <span>{webinar.host.swapsDone} swaps taught</span>
                  </div>
                </div>
              </div>
              <p className={styles.hostBio}>{detail.hostBio}</p>
              <Link href={ROUTES.profile(webinar.host.name.toLowerCase().replace(/\s+/g, '-'))} className="btn btn-outline btn-sm">
                View host profile <ChevronRight size={14} />
              </Link>
            </section>

            <section className={`${styles.card} card`}>
              <h2>Before you join</h2>
              <ul className={styles.reqList}>
                {detail.requirements.map(req => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </section>
          </div>

          <aside className={styles.aside}>
            <div className={`${styles.asideCard} card`}>
              <div className={styles.asideTitle}>Session details</div>
              <div className={styles.asideRow}><Calendar size={15} /><span>{webinar.date}</span></div>
              <div className={styles.asideRow}><Clock size={15} /><span>{webinar.time}</span></div>
              <div className={styles.asideRow}><Clock size={15} /><span>{webinar.duration}</span></div>
              <div className={styles.asideRow}><Users size={15} /><span>{webinar.seatsLeft} seats left</span></div>
              <div className={styles.asideRow}><Video size={15} /><span>Streamed in HD · English</span></div>
              <button className="btn btn-primary btn-full" style={{ marginTop: 14 }} onClick={() => setPhase('room')}>
                {webinar.isLive ? 'Join live room' : registered ? 'Enter waiting room' : 'Preview the room'}
              </button>
            </div>

            <div className={`${styles.asideCard} card`}>
              <div className={styles.asideTitle}>More talks</div>
              {mockWebinars.filter(w => w.id !== webinar.id).slice(0, 3).map(w => (
                <Link key={w.id} href={`${ROUTES.talks}/${w.id}`} className={styles.moreTalk}>
                  <div className={styles.moreTalkTitle}>{w.title}</div>
                  <div className={styles.moreTalkMeta}>{w.host.name} · {w.date}</div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
