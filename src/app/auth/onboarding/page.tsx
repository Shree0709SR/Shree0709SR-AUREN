'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { skillCategories, mockUsers } from '@/lib/mockData';
import { getSafeRedirectPath, ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type Step = 'teach' | 'learn' | 'follow';

export default function OnboardingPage() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>('teach');
  const [teaches, setTeaches] = useState<string[]>([]);
  const [learns, setLearns] = useState<string[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [nextPath, setNextPath] = useState(ROUTES.home);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(getSafeRedirectPath(params.get('next'), ROUTES.home));
  }, []);

  const stepIndex = { teach: 0, learn: 1, follow: 2 };
  const totalSteps = 3;
  const progress = ((stepIndex[step] + 1) / totalSteps) * 100;

  const toggleSkill = (
    skill: string,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    max = 10
  ) => {
    if (list.includes(skill)) {
      setList(l => l.filter(s => s !== skill));
    } else if (list.length < max) {
      setList(l => [...l, skill]);
    }
  };

  const handleNext = () => {
    if (step === 'teach') setStep('learn');
    else if (step === 'learn') setStep('follow');
    else {
      updateUser({ onboardingComplete: true, profileStrength: 40 });
      router.push(nextPath);
    }
  };

  const handleSkip = () => {
    if (step === 'teach') setStep('learn');
    else if (step === 'learn') setStep('follow');
    else {
      updateUser({ onboardingComplete: true });
      router.push(nextPath);
    }
  };

  const stepMeta = {
    teach: { title: `Hi ${user?.name?.split(' ')[0] ?? 'there'}! What can you teach?`, desc: 'Pick up to 10 skills. These show up in swap matches — you\'ll never be asked to teach something you don\'t know.', min: 1, label: 'skill' },
    learn: { title: 'What do you want to learn?', desc: 'Pick up to 10 skills you\'d love to get better at. We\'ll find people who can teach them and matches for swaps.', min: 1, label: 'skill' },
    follow: { title: 'Follow people to get started', desc: 'Your home feed will fill up with their posts and updates. You can always change this later.', min: 1, label: 'person' },
  };
  const meta = stepMeta[step];

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.logoMark}>
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round"/>
            <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round"/>
            <circle cx="8" cy="18" r="2.5" fill="#3B3F9E"/>
            <circle cx="20" cy="10" r="2.5" fill="#F28C28"/>
          </svg>
          <span className={styles.logoText}>Growly</span>
        </div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
        <span className={styles.progressLabel}>Step {stepIndex[step] + 1} of {totalSteps}</span>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <div className={styles.inner}>
          <div className={styles.stepHeader} key={step}>
            <h1 className={styles.stepTitle}>{meta.title}</h1>
            <p className={styles.stepDesc}>{meta.desc}</p>
          </div>

          {/* Teach skills */}
          {step === 'teach' && (
            <div className={styles.skillPicker}>
              {teaches.length > 0 && (
                <div className={styles.selected}>
                  {teaches.map(s => (
                    <button key={s} className="chip selected" onClick={() => setTeaches(t => t.filter(x => x !== s))}>
                      {s} ✕
                    </button>
                  ))}
                </div>
              )}
              {skillCategories.map(cat => (
                <div key={cat.id} className={styles.skillCat}>
                  <div className={styles.skillCatLabel}>{cat.emoji} {cat.label}</div>
                  <div className={styles.skillList}>
                    {cat.skills.map(skill => (
                      <button
                        key={skill}
                        className={`chip chip-selectable ${teaches.includes(skill) ? 'selected' : ''}`}
                        onClick={() => toggleSkill(skill, teaches, setTeaches)}
                      >
                        {teaches.includes(skill) && <Check size={12} />}
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Learn skills */}
          {step === 'learn' && (
            <div className={styles.skillPicker}>
              {learns.length > 0 && (
                <div className={styles.selected}>
                  {learns.map(s => (
                    <button key={s} className="chip selected" onClick={() => setLearns(l => l.filter(x => x !== s))}>
                      {s} ✕
                    </button>
                  ))}
                </div>
              )}
              {skillCategories.map(cat => (
                <div key={cat.id} className={styles.skillCat}>
                  <div className={styles.skillCatLabel}>{cat.emoji} {cat.label}</div>
                  <div className={styles.skillList}>
                    {cat.skills.map(skill => (
                      <button
                        key={skill}
                        className={`chip chip-selectable ${learns.includes(skill) ? 'selected' : ''}`}
                        onClick={() => toggleSkill(skill, learns, setLearns)}
                      >
                        {learns.includes(skill) && <Check size={12} />}
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Follow people */}
          {step === 'follow' && (
            <div className={styles.followGrid}>
              {mockUsers.map(u => (
                <div
                  key={u.id}
                  className={`${styles.followCard} card ${following.includes(u.id) ? styles.followSelected : ''}`}
                  onClick={() => {
                    if (following.includes(u.id)) setFollowing(f => f.filter(x => x !== u.id));
                    else setFollowing(f => [...f, u.id]);
                  }}
                >
                  <div className={styles.followTop}>
                    <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: 18 }}>
                      {u.initials}
                    </div>
                    {following.includes(u.id) && (
                      <div className={styles.followCheckmark}>
                        <Check size={14} />
                      </div>
                    )}
                  </div>
                  <div className={styles.followName}>{u.name}</div>
                  <div className={styles.followHeadline}>{u.headline}</div>
                  <div className={styles.followSkills}>
                    {u.teaches.slice(0, 2).map(s => (
                      <span key={s} className="chip" style={{ fontSize: '10px' }}>{s}</span>
                    ))}
                  </div>
                  <div className={styles.followRating}>
                    ⭐ {u.rating} · {u.swapsDone} swaps
                    {u.isVerified && <span className="badge badge-teal" style={{ marginLeft: 4 }}>✓</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className={styles.actions}>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleNext}
            >
              {step === 'follow' ? 'Go to Growly' : 'Continue'}
              <ArrowRight size={18} />
            </button>
            <button className="btn btn-ghost" onClick={handleSkip}>
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
