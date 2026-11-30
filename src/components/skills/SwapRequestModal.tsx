'use client';

import React, { useState } from 'react';
import { X, Zap, Calendar, Clock, Video, MessageSquare, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { MockUser } from '@/lib/mockData';
import styles from './SwapRequestModal.module.css';

interface Props {
  targetUser: MockUser;
  onClose: () => void;
}

const mySkills = ['React', 'TypeScript', 'Node.js', 'Next.js'];
const timeSlots = [
  ['9:00 AM', '10:00 AM', '11:00 AM'],
  ['2:00 PM', '3:00 PM', '4:00 PM'],
  ['6:00 PM', '7:00 PM', '8:00 PM'],
];
const days = ['Mon Dec 2', 'Tue Dec 3', 'Wed Dec 4', 'Thu Dec 5', 'Fri Dec 6', 'Sat Dec 7', 'Sun Dec 8'];
const methods = [
  { id: 'video', icon: <Video size={16} />, label: 'Video call', desc: 'On Hunar — built-in video room' },
  { id: 'chat', icon: <MessageSquare size={16} />, label: 'Chat session', desc: 'Text-based session with file sharing' },
];

export default function SwapRequestModal({ targetUser, onClose }: Props) {
  const [step, setStep] = useState(1);
  const [mySkill, setMySkill] = useState('');
  const [theirSkill, setTheirSkill] = useState('');
  const [duration, setDuration] = useState(60);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [method, setMethod] = useState('video');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const totalSteps = 4;
  const canNext = (
    (step === 1 && mySkill && theirSkill) ||
    (step === 2 && selectedDay && selectedTime) ||
    (step === 3 && method) ||
    step === 4
  );

  const handleSubmit = () => {
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className={`modal ${styles.modal}`} onClick={e => e.stopPropagation()}>
          <div className={styles.successPanel}>
            <div className={styles.successIcon}><Check size={40} /></div>
            <h2 className={styles.successTitle}>Swap request sent!</h2>
            <p className={styles.successDesc}>
              You requested to teach <strong>{mySkill}</strong> in exchange for <strong>{theirSkill}</strong> from {targetUser.name}.<br />
              You'll get a notification when they respond.
            </p>
            <div className={styles.successMeta}>
              <span>📅 {selectedDay}</span>
              <span>🕐 {selectedTime}</span>
              <span>⏱ {duration} min</span>
              <span>{method === 'video' ? '📹 Video call' : '💬 Chat'}</span>
            </div>
            <button className="btn btn-primary btn-full" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${styles.modal}`} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 4 }}>Swap request · Step {step} of {totalSteps}</div>
            <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Request a skill swap with {targetUser.name}</h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
        </div>

        {/* Progress */}
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${(step / totalSteps) * 100}%` }} />
        </div>

        <div className="modal-body">
          {/* Step 1: Choose skills */}
          {step === 1 && (
            <div className={styles.stepContent}>
              <div className={styles.swapExchange}>
                <div className={styles.swapSide}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>I will teach</div>
                  <div className={styles.skillOptions}>
                    {mySkills.map(s => (
                      <button
                        key={s}
                        className={`${styles.skillOption} ${mySkill === s ? styles.skillOptionSelected : ''}`}
                        onClick={() => setMySkill(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.swapIcon}><Zap size={24} /></div>
                <div className={styles.swapSide}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-saffron-dark)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>They will teach</div>
                  <div className={styles.skillOptions}>
                    {targetUser.teaches.map(s => (
                      <button
                        key={s}
                        className={`${styles.skillOption} ${styles.skillOptionSaffron} ${theirSkill === s ? styles.skillOptionSaffronSelected : ''}`}
                        onClick={() => setTheirSkill(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {mySkill && theirSkill && (
                <div className={styles.swapPreview}>
                  <Zap size={14} style={{ color: 'var(--color-saffron)' }} />
                  <strong>{mySkill}</strong> ↔ <strong>{theirSkill}</strong> · 1 Hunar credit
                </div>
              )}

              <div className="form-group" style={{ marginTop: 20 }}>
                <label className="form-label">Session duration</label>
                <div className={styles.durationOptions}>
                  {[30, 60, 90, 120].map(d => (
                    <button
                      key={d}
                      className={`${styles.durationBtn} ${duration === d ? styles.durationBtnActive : ''}`}
                      onClick={() => setDuration(d)}
                    >
                      {d} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Pick a time */}
          {step === 2 && (
            <div className={styles.stepContent}>
              <h3 className={styles.stepLabel}>Pick a day</h3>
              <div className={styles.dayPicker}>
                {days.map(d => (
                  <button
                    key={d}
                    className={`${styles.dayBtn} ${selectedDay === d ? styles.dayBtnActive : ''}`}
                    onClick={() => setSelectedDay(d)}
                  >
                    <span className={styles.dayName}>{d.split(' ')[0]}</span>
                    <span className={styles.dayDate}>{d.split(' ').slice(1).join(' ')}</span>
                  </button>
                ))}
              </div>

              <h3 className={styles.stepLabel} style={{ marginTop: 20 }}>Pick a time <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 400 }}>IST</span></h3>
              {timeSlots.map((row, ri) => (
                <div key={ri} className={styles.timeRow}>
                  {row.map(t => (
                    <button
                      key={t}
                      className={`${styles.timeBtn} ${selectedTime === t ? styles.timeBtnActive : ''}`}
                      onClick={() => setSelectedTime(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Step 3: Method */}
          {step === 3 && (
            <div className={styles.stepContent}>
              <h3 className={styles.stepLabel}>Session method</h3>
              {methods.map(m => (
                <button
                  key={m.id}
                  className={`${styles.methodCard} ${method === m.id ? styles.methodCardActive : ''}`}
                  onClick={() => setMethod(m.id)}
                >
                  <div className={styles.methodIcon}>{m.icon}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{m.label}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{m.desc}</div>
                  </div>
                  {method === m.id && <Check size={16} style={{ color: 'var(--color-primary)', marginLeft: 'auto' }} />}
                </button>
              ))}
            </div>
          )}

          {/* Step 4: Message */}
          {step === 4 && (
            <div className={styles.stepContent}>
              <div className={styles.reviewCard}>
                <h3 style={{ fontWeight: 700, fontSize: '16px', marginBottom: 16 }}>Swap summary</h3>
                <div className={styles.reviewRows}>
                  <div className={styles.reviewRow}><span>You teach</span><strong>{mySkill}</strong></div>
                  <div className={styles.reviewRow}><span>They teach</span><strong>{theirSkill}</strong></div>
                  <div className={styles.reviewRow}><span>Date</span><strong>{selectedDay}</strong></div>
                  <div className={styles.reviewRow}><span>Time</span><strong>{selectedTime} IST</strong></div>
                  <div className={styles.reviewRow}><span>Duration</span><strong>{duration} minutes</strong></div>
                  <div className={styles.reviewRow}><span>Method</span><strong>{method === 'video' ? '📹 Video call' : '💬 Chat session'}</strong></div>
                  <div className={styles.reviewRow}><span>Credits</span><strong style={{ color: 'var(--color-teal)' }}>1 Hunar credit</strong></div>
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Add a message <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>(optional)</span></label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder={`Hi ${targetUser.name}! I'd love to swap ${mySkill} for ${theirSkill}. I'm a ${['beginner', 'intermediate'][0]} in ${theirSkill} and have been teaching ${mySkill} for 2 years.`}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  style={{ resize: 'none' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          {step > 1 && (
            <button className="btn btn-outline" onClick={() => setStep(s => s - 1)}>
              <ChevronLeft size={16} /> Back
            </button>
          )}
          <div style={{ flex: 1 }} />
          {step < totalSteps ? (
            <button
              className="btn btn-primary"
              disabled={!canNext}
              onClick={() => setStep(s => s + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button className="btn btn-saffron" onClick={handleSubmit}>
              <Zap size={16} /> Send swap request
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
