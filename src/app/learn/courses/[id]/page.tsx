'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Award, BookOpen, Check, CheckCircle2, ChevronDown, ChevronRight,
  Clock, Download, Globe, Lock, Play, PlayCircle, Star, Users, X, Zap,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockCourseModules, mockCourses, mockUsers } from '@/lib/mockData';
import type { MockCourse, MockLesson, MockModule } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type Tab = 'curriculum' | 'overview' | 'instructor' | 'reviews';

const reviews = [
  { id: 'r1', user: mockUsers[1], rating: 5, time: '2 weeks ago', text: 'The best structured React course I have taken. Priya explains the "why" behind every pattern and the projects are genuinely useful.' },
  { id: 'r2', user: mockUsers[4], rating: 4, time: '1 month ago', text: 'Really strong curriculum. The custom hooks module alone was worth it. Would love a few more exercises on testing.' },
  { id: 'r3', user: mockUsers[2], rating: 5, time: '1 month ago', text: 'Clear, fast-paced and practical. I shipped a typed dashboard at work the week after finishing chapter 3.' },
];

function flattenLessons(modules: MockModule[]): MockLesson[] {
  return modules.flatMap(m => m.lessons);
}

function InstructorCard({ course }: { course: MockCourse }) {
  return (
    <div className={`${styles.instructorCard} card`}>
      <div className={styles.instructorHeader}>
        <div className="avatar avatar-xl" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '26px' }}>
          {course.instructor.initials}
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '18px', fontWeight: 800 }}>
            {course.instructor.name}
            {course.instructor.isVerified && <span className="verified-badge">✓</span>}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>{course.instructor.headline}</div>
        </div>
      </div>
      <p className={styles.instructorBio}>
        {course.instructor.name.split(' ')[0]} has completed {course.instructor.swapsDone} skill swaps on Hunar and
        teaches {course.instructor.teaches.join(', ')}. Known for practical, project-first lessons and
        patient feedback, with a {course.instructor.rating}★ rating across {course.instructor.reviews} reviews.
      </p>
      <div className={styles.instructorStats}>
        <div><strong>{course.instructor.rating}</strong><span>Instructor rating</span></div>
        <div><strong>{course.students.toLocaleString('en-IN')}</strong><span>Students</span></div>
        <div><strong>{course.lessons}</strong><span>Lessons</span></div>
      </div>
      <Link href={ROUTES.profile(course.instructor.id === 'u1' ? 'priya-nair' : course.instructor.name.toLowerCase().replace(/\s+/g, '-'))} className="btn btn-outline btn-sm">
        View full profile <ChevronRight size={14} />
      </Link>
    </div>
  );
}

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const course = useMemo(
    () => mockCourses.find(c => c.id === params.id) ?? mockCourses[0],
    [params.id],
  );
  const modules = useMemo(() => mockCourseModules[course.id] ?? [], [course.id]);
  const lessons = useMemo(() => flattenLessons(modules), [modules]);

  const [tab, setTab] = useState<Tab>('curriculum');
  const [openModules, setOpenModules] = useState<string[]>(() => modules.slice(0, 2).map(m => m.id));
  const [completed, setCompleted] = useState<Set<string>>(
    () => new Set(lessons.filter(l => l.completed).map(l => l.id)),
  );
  const [activeLesson, setActiveLesson] = useState<MockLesson | null>(null);
  const [enrolled, setEnrolled] = useState(course.isEnrolled);
  const [saved, setSaved] = useState(false);

  const totalLessons = lessons.length || course.lessons;
  const progress = Math.round((completed.size / Math.max(totalLessons, 1)) * 100);
  const activeIndex = activeLesson ? lessons.findIndex(l => l.id === activeLesson.id) : -1;

  const toggleModule = (id: string) =>
    setOpenModules(open => open.includes(id) ? open.filter(m => m !== id) : [...open, id]);

  const openLesson = (lesson: MockLesson) => {
    if (!enrolled && !lesson.isFreePreview) return;
    setActiveLesson(lesson);
  };

  const markComplete = () => {
    if (!activeLesson) return;
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(activeLesson.id)) next.delete(activeLesson.id);
      else next.add(activeLesson.id);
      return next;
    });
  };

  const goToLesson = (offset: number) => {
    const target = lessons[activeIndex + offset];
    if (target) setActiveLesson(target);
  };

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Hero */}
        <div className={styles.hero}>
          <div className={styles.heroInner}>
            <Link href={ROUTES.courses} className={styles.backLink}>
              <ArrowLeft size={15} /> All courses
            </Link>
            <div className={styles.heroGrid}>
              <div className={styles.heroText}>
                <div className={styles.heroBadges}>
                  <span className="badge badge-primary">{course.level}</span>
                  <span className="badge badge-neutral">{course.tags[0]}</span>
                  {course.isFree
                    ? <span className="badge badge-teal">Free</span>
                    : <span className="badge badge-saffron">Bestseller</span>}
                </div>
                <h1 className={styles.title}>{course.title}</h1>
                <p className={styles.subtitle}>{course.description}</p>
                <div className={styles.metaRow}>
                  <span className={styles.rating}><Star size={15} fill="currentColor" /> {course.rating}</span>
                  <span>({course.students.toLocaleString('en-IN')} students)</span>
                  <span className={styles.dot}>·</span>
                  <span><Clock size={14} /> {course.duration}</span>
                  <span className={styles.dot}>·</span>
                  <span><BookOpen size={14} /> {course.lessons} lessons</span>
                  <span className={styles.dot}>·</span>
                  <span>Updated Nov 2026</span>
                </div>
                <div className={styles.heroInstructor}>
                  <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>
                    {course.instructor.initials}
                  </div>
                  <span>Taught by <strong>{course.instructor.name}</strong></span>
                  {course.instructor.isVerified && <span className="verified-badge">✓</span>}
                </div>
              </div>

              {/* Preview card */}
              <div className={styles.previewCard}>
                <div className={styles.previewThumb}>
                  <div className={styles.previewThumbInner}>
                    <PlayCircle size={44} />
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>Course preview</div>
                    {lessons[0] && (
                      <button className={styles.previewPlay} onClick={() => {
                        const firstFree = lessons.find(l => l.isFreePreview) ?? lessons[0];
                        setTab('curriculum');
                        setActiveLesson(firstFree);
                      }}>
                        <Play size={14} fill="currentColor" /> Watch free preview
                      </button>
                    )}
                  </div>
                </div>
                <div className={styles.previewBody}>
                  <div className={styles.priceRow}>
                    {course.isFree
                      ? <span className={styles.price}>Free</span>
                      : <span className={styles.price}>₹{course.price.toLocaleString('en-IN')}</span>}
                    {!course.isFree && <span className={styles.priceStrike}>₹{(course.price * 2).toLocaleString('en-IN')}</span>}
                  </div>
                  {enrolled && (
                    <div className={styles.progressBlock}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 6 }}>
                        <span>Your progress</span>
                        <span style={{ color: 'var(--color-teal)', fontWeight: 700 }}>{progress}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill progress-teal" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}
                  {enrolled ? (
                    <button className="btn btn-teal btn-full btn-lg" onClick={() => {
                      const nextLesson = lessons.find(l => !completed.has(l.id)) ?? lessons[0];
                      setTab('curriculum');
                      setActiveLesson(nextLesson);
                    }}>
                      <Play size={17} /> Continue learning
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-full btn-lg" onClick={() => setEnrolled(true)}>
                      <Zap size={17} /> {course.isFree ? 'Enroll for free' : `Enroll for ₹${course.price.toLocaleString('en-IN')}`}
                    </button>
                  )}
                  <button className="btn btn-outline btn-full" style={{ marginTop: 10 }} onClick={() => setSaved(s => !s)}>
                    {saved ? '✓ Saved to wishlist' : 'Save for later'}
                  </button>
                  <div className={styles.includes}>
                    <div className={styles.includesTitle}>This course includes</div>
                    {[
                      { icon: <PlayCircle size={14} />, text: `${course.lessons} lessons · ${course.duration}` },
                      { icon: <Download size={14} />, text: 'Downloadable resources' },
                      { icon: <Award size={14} />, text: 'Certificate of completion' },
                      { icon: <Globe size={14} />, text: 'Lifetime access in English + हिन्दी' },
                      { icon: <Users size={14} />, text: 'Course community & live Q&A' },
                    ].map(item => (
                      <div key={item.text} className={styles.includeRow}>
                        {item.icon} {item.text}
                      </div>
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
            <div className="tabs">
              {([
                { id: 'curriculum', label: `Curriculum (${totalLessons})` },
                { id: 'overview', label: 'Overview' },
                { id: 'instructor', label: 'Instructor' },
                { id: 'reviews', label: 'Reviews' },
              ] as { id: Tab; label: string }[]).map(t => (
                <button key={t.id} className={`tab-item ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'curriculum' && (
              <div className={styles.curriculum}>
                <div className={styles.sectionHead}>
                  <div>
                    <h2>Course content</h2>
                    <p>{modules.length} modules · {totalLessons} lessons · {course.duration} total</p>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setOpenModules(openModules.length === modules.length ? [] : modules.map(m => m.id))}>
                    {openModules.length === modules.length ? 'Collapse all' : 'Expand all'}
                  </button>
                </div>

                {modules.map((mod, mi) => {
                  const isOpen = openModules.includes(mod.id);
                  const moduleDone = mod.lessons.filter(l => completed.has(l.id)).length;
                  return (
                    <div key={mod.id} className={styles.module}>
                      <button className={styles.moduleHead} onClick={() => toggleModule(mod.id)}>
                        <span className={styles.moduleChevron}>
                          {isOpen ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                        </span>
                        <div className={styles.moduleTitle}>
                          <span className={styles.moduleIndex}>Module {mi + 1}</span>
                          <span>{mod.title}</span>
                        </div>
                        <span className={styles.moduleMeta}>
                          {moduleDone}/{mod.lessons.length} done
                        </span>
                      </button>
                      {isOpen && (
                        <div className={styles.lessonList}>
                          {mod.lessons.map(lesson => {
                            const locked = !enrolled && !lesson.isFreePreview;
                            const done = completed.has(lesson.id);
                            return (
                              <button
                                key={lesson.id}
                                className={`${styles.lessonRow} ${locked ? styles.lessonLocked : ''}`}
                                onClick={() => openLesson(lesson)}
                                disabled={locked}
                              >
                                <span className={`${styles.lessonIcon} ${done ? styles.lessonIconDone : ''}`}>
                                  {done ? <Check size={13} /> : locked ? <Lock size={12} /> : <Play size={12} fill="currentColor" />}
                                </span>
                                <span className={styles.lessonTitle}>{lesson.title}</span>
                                {lesson.isFreePreview && <span className="badge badge-teal" style={{ fontSize: '10px' }}>Preview</span>}
                                {lesson.type === 'quiz' && <span className="badge badge-neutral" style={{ fontSize: '10px' }}>Quiz</span>}
                                {lesson.type === 'project' && <span className="badge badge-saffron" style={{ fontSize: '10px' }}>Project</span>}
                                <span className={styles.lessonDuration}>{lesson.duration}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'overview' && (
              <div className={styles.overview}>
                <div className={`${styles.textCard} card`}>
                  <h2>About this course</h2>
                  <p>{course.description}</p>
                  <p>
                    This course is built around doing, not watching. Every module ends with a small project or
                    checkpoint quiz, and the final capstone mirrors the kind of work you would be asked to do in a
                    real job. Lessons are recorded in short, focused segments so you can learn between meetings.
                  </p>
                  <h3>What you&apos;ll learn</h3>
                  <ul className={styles.checkList}>
                    {[
                      `Build production-ready projects with ${course.tags.join(', ')}`,
                      'Debug confidently instead of guessing at errors',
                      'Structure code so teammates can read and extend it',
                      'Prepare a portfolio piece you can show in interviews',
                      'Get a certificate you can add to your Hunar profile',
                    ].map(item => (
                      <li key={item}><CheckCircle2 size={16} /> {item}</li>
                    ))}
                  </ul>
                  <h3>Requirements</h3>
                  <ul className={styles.bulletList}>
                    <li>Comfort with basic programming concepts</li>
                    <li>A laptop with Node.js installed (free)</li>
                    <li>2–3 focused hours per week</li>
                  </ul>
                </div>
                <InstructorCard course={course} />
              </div>
            )}

            {tab === 'instructor' && <InstructorCard course={course} />}

            {tab === 'reviews' && (
              <div className={styles.reviews}>
                <div className={`${styles.ratingSummary} card`}>
                  <div className={styles.bigRating}>
                    <span>{course.rating}</span>
                    <div className="stars">
                      {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} fill="currentColor" />)}
                    </div>
                    <small>{course.students.toLocaleString('en-IN')} students</small>
                  </div>
                  <div className={styles.ratingBars}>
                    {[5, 4, 3, 2, 1].map(star => {
                      const width = star === 5 ? 74 : star === 4 ? 19 : star === 3 ? 5 : star === 2 ? 1 : 1;
                      return (
                        <div key={star} className={styles.ratingBarRow}>
                          <span>{star}★</span>
                          <div className="progress-bar"><div className="progress-fill progress-saffron" style={{ width: `${width}%` }} /></div>
                          <span>{width}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {reviews.map(r => (
                  <div key={r.id} className={`${styles.reviewCard} card`}>
                    <div className={styles.reviewHead}>
                      <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>{r.user.initials}</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px' }}>{r.user.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{r.user.headline}</div>
                      </div>
                      <div className={styles.reviewStars}>
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star key={s} size={13} fill={s <= r.rating ? 'currentColor' : 'none'} />
                        ))}
                        <span>{r.time}</span>
                      </div>
                    </div>
                    <p>{r.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky sidebar (desktop) */}
          <aside className={styles.aside}>
            <div className={`${styles.asideCard} card`}>
              <div className={styles.asidePrice}>
                {course.isFree ? 'Free' : `₹${course.price.toLocaleString('en-IN')}`}
              </div>
              <button
                className={`btn btn-full ${enrolled ? 'btn-teal' : 'btn-primary'}`}
                onClick={() => {
                  if (!enrolled) { setEnrolled(true); return; }
                  const nextLesson = lessons.find(l => !completed.has(l.id)) ?? lessons[0];
                  setTab('curriculum');
                  setActiveLesson(nextLesson);
                }}
              >
                {enrolled ? 'Continue learning' : 'Enroll now'}
              </button>
              <div className={styles.asideMeta}>
                <div><Clock size={14} /> {course.duration}</div>
                <div><BookOpen size={14} /> {totalLessons} lessons</div>
                <div><Award size={14} /> Certificate included</div>
              </div>
              <div className={styles.miniProgress}>
                <span>{completed.size} of {totalLessons} lessons complete</span>
                <div className="progress-bar">
                  <div className="progress-fill progress-teal" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Lesson player modal */}
      {activeLesson && (
        <div className={styles.playerOverlay} onClick={() => setActiveLesson(null)}>
          <div className={styles.player} onClick={e => e.stopPropagation()}>
            <div className={styles.playerTop}>
              <div>
                <div className={styles.playerCourse}>{course.title}</div>
                <div className={styles.playerTitle}>{activeLesson.title}</div>
              </div>
              <button className={styles.playerClose} onClick={() => setActiveLesson(null)} aria-label="Close player">
                <X size={18} />
              </button>
            </div>

            <div className={styles.videoStage}>
              <div className={styles.videoGlow} />
              <div className={styles.videoContent}>
                {activeLesson.type === 'quiz' ? (
                  <>
                    <div className={styles.videoBigIcon}>📝</div>
                    <div className={styles.videoLabel}>Checkpoint quiz</div>
                    <p className={styles.videoHint}>Answer 8 questions to unlock the next module.</p>
                    <button className="btn btn-primary">Start quiz</button>
                  </>
                ) : activeLesson.type === 'project' ? (
                  <>
                    <div className={styles.videoBigIcon}>🛠️</div>
                    <div className={styles.videoLabel}>Guided project</div>
                    <p className={styles.videoHint}>Build alongside the instructor. Source code is attached below.</p>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                      <button className="btn btn-primary"><Play size={15} /> Start project</button>
                      <button className="btn btn-outline"><Download size={15} /> Resources</button>
                    </div>
                  </>
                ) : (
                  <>
                    <button className={styles.bigPlay} aria-label="Play lesson">
                      <Play size={30} fill="currentColor" />
                    </button>
                    <div className={styles.videoLabel}>{activeLesson.title}</div>
                    <p className={styles.videoHint}>Mock video player · {activeLesson.duration} · 1080p</p>
                    <div className={styles.fakeControls}>
                      <span>00:00</span>
                      <div className="progress-bar" style={{ flex: 1 }}>
                        <div className="progress-fill progress-primary" style={{ width: '0%' }} />
                      </div>
                      <span>{activeLesson.duration}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className={styles.playerFooter}>
              <button
                className={`btn ${completed.has(activeLesson.id) ? 'btn-teal' : 'btn-outline'} btn-sm`}
                onClick={markComplete}
              >
                <CheckCircle2 size={15} /> {completed.has(activeLesson.id) ? 'Completed' : 'Mark as complete'}
              </button>
              <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                <button className="btn btn-outline btn-sm" disabled={activeIndex <= 0} onClick={() => goToLesson(-1)}>
                  Previous
                </button>
                <button className="btn btn-primary btn-sm" disabled={activeIndex >= lessons.length - 1} onClick={() => goToLesson(1)}>
                  Next lesson <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
