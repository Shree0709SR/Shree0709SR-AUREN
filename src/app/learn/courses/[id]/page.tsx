'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Award, CheckCircle2, Lock, Play, Plus, Star } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, apiPost, errorMessage } from '@/lib/apiClient';
import { formatPrice } from '@/lib/utils';

interface CourseDetailPayload {
  course: {
    id: string;
    title: string;
    description: string;
    category: string;
    level: string;
    language: string;
    estimatedDuration: string;
    isFree: boolean;
    price: number;
    instructor: { userId: string; name: string; organization?: string };
    enrollmentCount: number;
    rating: number;
    reviewCount: number;
    isInstructor: boolean;
    isEnrolled: boolean;
    progressPercent: number;
    certificateIssuedAt: string | null;
  };
  modules: Array<{
    id: string;
    title: string;
    lessons: Array<{
      id: string;
      title: string;
      lessonType: string;
      content: string;
      resourceUrl?: string;
      durationMinutes: number;
      isFreePreview: boolean;
      published: boolean;
      completed: boolean;
      locked: boolean;
    }>;
  }>;
  reviews: Array<{ id: string; rating: number; comment: string; userName: string; createdAt: string }>;
}

function CourseDetailContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [data, setData] = useState<CourseDetailPayload | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [loading, setLoading] = useState(true);

  const [newModTitle, setNewModTitle] = useState('');
  const [lessonForm, setLessonForm] = useState({ moduleId: '', title: '', content: '', lessonType: 'video' });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadCourse = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<CourseDetailPayload>(`/api/learn/courses/${id}`);
      setData(res.data);
      const firstLesson = res.data.modules[0]?.lessons[0];
      if (!activeLessonId && firstLesson) setActiveLessonId(firstLesson.id);
      if (res.data.modules[0] && !lessonForm.moduleId) {
        setLessonForm((f) => ({ ...f, moduleId: res.data.modules[0].id }));
      }
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [id, activeLessonId, lessonForm.moduleId]);

  useEffect(() => {
    const checkoutSessionId = searchParams.get('checkout_session_id');
    if (checkoutSessionId && user) {
      void apiPost(`/api/learn/courses/${id}/progress`, {
        action: 'verify_payment',
        sessionId: checkoutSessionId,
      })
        .then(() => {
          setNotice({ type: 'success', message: 'Payment verified! Course unlocked.' });
          return loadCourse();
        })
        .catch((err) => setNotice({ type: 'error', message: errorMessage(err) }));
    } else {
      void loadCourse();
    }
  }, [id, searchParams, user, loadCourse]);

  const handleEnroll = async () => {
    try {
      const res = await apiPost<{ enrolled: boolean; checkoutUrl?: string }>(`/api/learn/courses/${id}/enroll`);
      if (res.data.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
        return;
      }
      setNotice({ type: 'success', message: 'Enrolled in course!' });
      await loadCourse();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleCompleteLesson = async (lessonId: string) => {
    try {
      await apiPost(`/api/learn/courses/${id}/progress`, { action: 'complete_lesson', lessonId });
      setNotice({ type: 'success', message: 'Lesson marked completed!' });
      await loadCourse();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost(`/api/learn/courses/${id}`, { kind: 'module', title: newModTitle });
      setNewModTitle('');
      await loadCourse();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost(`/api/learn/courses/${id}`, { kind: 'lesson', ...lessonForm });
      setLessonForm((f) => ({ ...f, title: '', content: '' }));
      await loadCourse();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost(`/api/learn/courses/${id}/progress`, {
        action: 'review',
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewComment('');
      setNotice({ type: 'success', message: 'Review saved.' });
      await loadCourse();
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
    }
  };

  if (loading || !data) {
    return (
      <div style={{ maxWidth: 1000, margin: '24px auto', padding: 24 }}>
        <Notice notice={notice} onDismiss={() => setNotice(null)} />
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>{loading ? 'Loading course…' : 'Course unavailable'}</div>
      </div>
    );
  }

  const { course, modules, reviews } = data;
  const allLessons = modules.flatMap((m) => m.lessons);
  const currentLesson = allLessons.find((l) => l.id === activeLessonId) ?? allLessons[0];

  return (
    <div style={{ maxWidth: 1060, margin: '0 auto', padding: '24px var(--space-6)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Link href="/learn" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
        <ArrowLeft size={14} /> Back to Learning
      </Link>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <span className="badge badge-teal">{course.category}</span>
              <span className="chip">{course.level}</span>
              <span className="chip">{course.isFree ? 'Free' : formatPrice(course.price)}</span>
            </div>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800 }}>{course.title}</h1>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 6 }}>{course.description}</p>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 10 }}>
              Instructor: <strong>{course.instructor.name}</strong> · {course.enrollmentCount} students · ★ {course.rating.toFixed(1)} ({course.reviewCount})
            </div>
          </div>

          {!course.isEnrolled && !course.isInstructor && user && (
            <button type="button" className="btn btn-primary" onClick={() => void handleEnroll()}>
              {course.isFree ? 'Enroll Free' : `Buy Course (${formatPrice(course.price)})`}
            </button>
          )}
        </div>

        {course.isEnrolled && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span>Your Progress</span>
              <strong>{course.progressPercent}%</strong>
            </div>
            <div className="progress-bar"><div className="progress-fill progress-teal" style={{ width: `${course.progressPercent}%` }} /></div>
            {course.certificateIssuedAt && (
              <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--color-teal-subtle)', color: 'var(--color-teal)', fontSize: 13, fontWeight: 700 }}>
                <Award size={15} /> Certificate Earned! Completed on {new Date(course.certificateIssuedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Curriculum + Lesson Viewer */}
      <div className="dash-grid-2" style={{ gridTemplateColumns: undefined }}>
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 15, fontWeight: 800 }}>Curriculum</h2>
          {modules.map((m) => (
            <div key={m.id}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{m.title}</div>
              {m.lessons.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setActiveLessonId(l.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    marginBottom: 4,
                    cursor: 'pointer',
                    background: currentLesson?.id === l.id ? 'var(--color-primary-subtle)' : 'var(--color-bg-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--color-text)',
                  }}
                >
                  {l.locked ? <Lock size={12} /> : l.completed ? <CheckCircle2 size={12} color="var(--color-teal)" /> : <Play size={12} />}
                  <span style={{ flex: 1 }}>{l.title}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 24 }}>
          {currentLesson ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}>{currentLesson.title}</h2>
                <span className="chip">{currentLesson.lessonType} · {currentLesson.durationMinutes}m</span>
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--color-text-secondary)', whiteSpace: 'pre-wrap' }}>
                {currentLesson.content}
              </p>
              {course.isEnrolled && !currentLesson.locked && !currentLesson.completed && (
                <button type="button" className="btn btn-teal btn-sm" style={{ marginTop: 18 }} onClick={() => void handleCompleteLesson(currentLesson.id)}>
                  <CheckCircle2 size={14} /> Mark Lesson Complete
                </button>
              )}
            </>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No lessons added to this course yet.</p>
          )}
        </div>
      </div>

      {/* Instructor Studio */}
      {course.isInstructor && (
        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Instructor Studio — Add Modules & Lessons</h2>
          <form onSubmit={handleAddModule} style={{ display: 'flex', gap: 8 }}>
            <input type="text" required className="form-input" placeholder="New module title…" value={newModTitle} onChange={(e) => setNewModTitle(e.target.value)} style={{ flex: 1 }} />
            <button type="submit" className="btn btn-outline btn-sm"><Plus size={13} /> Add Module</button>
          </form>
          {modules.length > 0 && (
            <form onSubmit={handleAddLesson} className="responsive-grid-4">
              <select className="form-input" value={lessonForm.moduleId} onChange={(e) => setLessonForm((f) => ({ ...f, moduleId: e.target.value }))}>
                {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
              <input type="text" required className="form-input" placeholder="Lesson title…" value={lessonForm.title} onChange={(e) => setLessonForm((f) => ({ ...f, title: e.target.value }))} />
              <select className="form-input" value={lessonForm.lessonType} onChange={(e) => setLessonForm((f) => ({ ...f, lessonType: e.target.value }))}>
                <option value="video">Video</option>
                <option value="text">Text</option>
                <option value="pdf">PDF</option>
                <option value="quiz">Quiz</option>
                <option value="assignment">Assignment</option>
              </select>
              <button type="submit" className="btn btn-primary btn-sm">Add Lesson</button>
            </form>
          )}
        </div>
      )}

      {/* Reviews */}
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Student Reviews ({reviews.length})</h2>
        {course.isEnrolled && (
          <form onSubmit={handleSubmitReview} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <select className="form-input" value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} style={{ width: 'auto' }}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <input type="text" className="form-input" placeholder="Write a review…" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary btn-sm">Submit Review</button>
          </form>
        )}
        {reviews.map((r) => (
          <div key={r.id} style={{ padding: '8px 0', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
            <strong>{r.userName}</strong> <Star size={12} style={{ color: 'var(--color-saffron)' }} /> {r.rating}/5 — {r.comment}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CourseDetailPage() {
  return (
    <AuthGuard title="Sign in to view this course" description="Enroll, track lessons, and unlock course materials after signing into Growly.">
      <AppShell>
        <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Loading course…</div>}>
          <CourseDetailContent />
        </Suspense>
      </AppShell>
    </AuthGuard>
  );
}
