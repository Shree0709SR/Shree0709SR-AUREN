'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, Clock, BookOpen, PlusCircle, Play, ChevronRight, Award } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { mockCourses } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const levels = ['All levels', 'Beginner', 'Intermediate', 'Expert'];
const categories = ['All', 'Web Dev', 'Data Science', 'Design', 'Business', 'Cloud', 'Mobile', 'AI & ML'];

export default function CoursesPage() {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All levels');
  const [category, setCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('catalogue');

  const enrolled = mockCourses.filter(c => c.isEnrolled);
  const filtered = mockCourses.filter(c => {
    if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AuthGuard title="Sign in to access Courses" description="Browse structured learning tracks, track lesson completion, and earn certificates after signing in.">
      <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <h1 className={styles.pageTitle}>Hunar Learn</h1>
              <p className={styles.pageSubtitle}>Structured courses taught by verified experts. Free and paid.</p>
            </div>
            <Link href="/learn/host?mode=course" className="btn btn-primary">
              <PlusCircle size={16} /> Create a course
            </Link>
          </div>
          <div className="tabs" style={{ marginTop: 20 }}>
            {[
              { id: 'catalogue', label: 'Course Catalogue' },
              { id: 'enrolled', label: `My Learning (${enrolled.length})` },
              { id: 'studio', label: '🎬 Creator Studio' },
            ].map(t => (
              <button key={t.id} className={`tab-item ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          {activeTab === 'catalogue' && (
            <>
              {/* Search & filter */}
              <div className={styles.searchRow}>
                <div className={styles.searchWrap}>
                  <Search size={16} style={{ color: 'var(--color-text-muted)' }} />
                  <input type="search" placeholder="Search courses…" className={styles.searchInput} value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="form-input" value={level} onChange={e => setLevel(e.target.value)} style={{ width: 'auto', borderRadius: 'var(--radius-full)' }}>
                  {levels.map(l => <option key={l}>{l}</option>)}
                </select>
              </div>

              <div className={`${styles.catRow} scroll-x`}>
                {categories.map(cat => (
                  <button key={cat} className={`chip chip-selectable ${category === cat ? 'selected' : ''}`} onClick={() => setCategory(cat)}>{cat}</button>
                ))}
              </div>

              <div className={styles.coursesGrid}>
                {filtered.map(c => (
                  <div key={c.id} className={`${styles.courseCard} card card-hoverable`}>
                    <div className={styles.courseThumbnail}>
                      <div className={styles.courseThumbnailInner}>
                        <BookOpen size={32} style={{ color: 'rgba(255,255,255,0.8)' }} />
                      </div>
                      {c.isFree && <span className="badge badge-teal" style={{ position: 'absolute', top: 10, left: 10 }}>Free</span>}
                    </div>
                    <div className={styles.courseBody}>
                      <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                        <span className="badge badge-primary">{c.level}</span>
                        {c.isEnrolled && <span className="badge badge-teal">Enrolled</span>}
                      </div>
                      <h3 className={styles.courseTitle}>{c.title}</h3>
                      <div className={styles.courseInstructor}>
                        <div className="avatar avatar-xs" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '9px' }}>{c.instructor.initials}</div>
                        {c.instructor.name}
                        {c.instructor.isVerified && <span className="verified-badge">✓</span>}
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', lineHeight: 1.5, margin: '8px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {c.description}
                      </p>
                      <div className={styles.courseMeta}>
                        <span>⭐ {c.rating}</span>
                        <span>({c.students.toLocaleString('en-IN')} students)</span>
                        <span>·</span>
                        <span><Clock size={11} style={{ verticalAlign: 'middle' }} /> {c.duration}</span>
                        <span>·</span>
                        <span>{c.lessons} lessons</span>
                      </div>
                      {c.isEnrolled && c.progress !== undefined && (
                        <div style={{ marginTop: 8 }}>
                          <div className="progress-bar">
                            <div className="progress-fill progress-teal" style={{ width: `${c.progress}%` }} />
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: 4 }}>{c.progress}% complete</div>
                        </div>
                      )}
                    </div>
                    <div className={styles.courseFooter}>
                      <div className={styles.coursePrice}>
                        {c.isFree ? <span style={{ color: 'var(--color-teal)', fontWeight: 700 }}>Free</span> : <span style={{ fontWeight: 800, fontSize: '18px' }}>₹{c.price}</span>}
                      </div>
                      <Link href={`${ROUTES.courses}/${c.id}`} className={`btn btn-sm ${c.isEnrolled ? 'btn-teal' : c.isFree ? 'btn-primary' : 'btn-saffron'}`}>
                        {c.isEnrolled ? 'Continue' : c.isFree ? 'Enroll free' : 'Enroll now'}
                        <ChevronRight size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'enrolled' && (
            <div className={styles.enrolledSection}>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: 20 }}>My Learning</h2>
              {enrolled.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
                  <BookOpen size={40} style={{ margin: '0 auto 12px' }} />
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-text)', marginBottom: 8 }}>No courses yet</h3>
                  <p>Browse the catalogue and enroll in your first course!</p>
                  <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => setActiveTab('catalogue')}>Browse courses</button>
                </div>
              ) : (
                <div className={styles.enrolledGrid}>
                  {enrolled.map(c => (
                    <div key={c.id} className={`${styles.enrolledCard} card card-hoverable`}>
                      <div className={styles.enrolledCardBody}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span className="badge badge-primary">{c.level}</span>
                          <Award size={16} style={{ color: 'var(--color-saffron)' }} />
                        </div>
                        <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', marginBottom: 4 }}>{c.title}</h3>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 12 }}>by {c.instructor.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-teal)', fontWeight: 600, marginBottom: 8 }}>Next: {c.nextLesson}</div>
                        <div className="progress-bar">
                          <div className="progress-fill progress-teal" style={{ width: `${c.progress}%` }} />
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: 6, marginBottom: 14 }}>{c.progress}% complete</div>
                        <Link href={`${ROUTES.courses}/${c.id}`} className="btn btn-teal btn-sm btn-full">
                          <Play size={13} /> Continue
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'studio' && (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: 16 }}>🎬</div>
              <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 8 }}>Creator Studio</h2>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: 24, maxWidth: 400, margin: '0 auto 24px' }}>
                Complete your educator profile to start creating and publishing courses.
              </p>
              <button className="btn btn-primary btn-lg">
                Set up educator profile
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
    </AuthGuard>
  );
}
