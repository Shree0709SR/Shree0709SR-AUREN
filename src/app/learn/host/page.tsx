'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, BookOpen, Calendar, Check, Radio, Video } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import Notice, { type NoticeState } from '@/components/ui/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { apiPost, errorMessage } from '@/lib/apiClient';

type HostMode = 'choose' | 'live' | 'webinar' | 'course';

function HostCenterContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = (searchParams.get('mode') as HostMode | null) ?? 'choose';

  const [mode, setMode] = useState<HostMode>(initialMode);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Host Live form
  const [liveForm, setLiveForm] = useState({
    title: '',
    organization: '',
    category: 'Web Dev',
    topic: '',
    description: '',
    coverImage: '',
    audienceTag: 'technical' as 'technical' | 'professional' | 'student' | 'general',
    accessType: 'public' as 'public' | 'restricted',
    maxParticipants: 50,
    requireCamera: false,
    requireMic: false,
    allowScreenShare: true,
    allowChat: true,
  });

  // Host Webinar 7-step form
  const [step, setStep] = useState(1);
  const [wForm, setWForm] = useState({
    // Step 1: Organizer
    organization: '',
    organizerEmail: '',
    coHosts: '',
    promoters: '',
    contactInfo: '',
    organizerBio: '',
    // Step 2: Details
    title: '',
    description: '',
    category: 'Web Dev',
    topic: '',
    objectives: '',
    coverImage: '',
    speakers: '',
    language: 'English',
    tags: '',
    prerequisites: '',
    agenda: '',
    audienceTag: 'professional' as 'technical' | 'professional' | 'student' | 'general',
    isWorkshop: false,
    // Step 3: Scheduling
    date: '',
    startTime: '18:00',
    endTime: '19:00',
    timeZone: 'Asia/Kolkata',
    regOpens: '',
    regCloses: '',
    reminderSchedule: '24h, 1h',
    // Step 4: Visibility
    accessType: 'public' as 'public' | 'restricted' | 'limited_seat' | 'selected_attendee' | 'followers_only',
    maxParticipants: 100,
    // Step 5: Registration conditions
    registrationRequired: true,
    approvalRequired: false,
    studentOnly: false,
    requiredSkills: '',
    allowedOrganizations: '',
    customQuestions: '',
    terms: '',
    attendanceRequirement: '',
    waitlistEnabled: true,
    // Step 6: Promotion
    promoVideoUrl: '',
  });

  // Create Course form
  const [cForm, setCForm] = useState({
    title: '',
    organization: '',
    description: '',
    category: 'Web Dev',
    level: 'beginner' as 'beginner' | 'intermediate' | 'expert',
    objectives: '',
    prerequisites: '',
    thumbnailUrl: '',
    trailerUrl: '',
    language: 'English',
    estimatedDuration: '6 hours',
    isFree: true,
    price: 999,
    refundPolicy: '7-day refund policy',
    certificateEnabled: true,
    enrollmentLimit: 500,
    accessDurationDays: 365,
    initialModuleTitle: 'Module 1: Foundations',
    initialLessonTitle: 'Welcome & Overview',
    status: 'published' as 'draft' | 'published',
  });

  if (!user) {
    return (
      <div style={{ maxWidth: 640, margin: '40px auto', padding: 32 }} className="card">
        <h1 style={{ fontWeight: 800, fontSize: 22, marginBottom: 8 }}>Sign in to open Host Center</h1>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16 }}>
          Create live sessions, multi-step webinars, or free/paid courses.
        </p>
        <Link href="/auth/login" className="btn btn-primary btn-sm">Sign in</Link>
      </div>
    );
  }

  const handleStartLive = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const now = new Date();
      const ends = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      const { data } = await apiPost<{ event: { id: string } }>('/api/learn/events', {
        eventType: 'live_session',
        title: liveForm.title.trim(),
        description: liveForm.description.trim(),
        category: liveForm.category,
        topic: liveForm.topic,
        audienceTag: liveForm.audienceTag,
        organization: liveForm.organization || undefined,
        coverImage: liveForm.coverImage || undefined,
        startsAt: now.toISOString(),
        endsAt: ends.toISOString(),
        accessType: liveForm.accessType,
        maxParticipants: Number(liveForm.maxParticipants) || 50,
        registrationRequired: liveForm.accessType === 'restricted',
        moderation: {
          requireCamera: liveForm.requireCamera,
          requireMic: liveForm.requireMic,
          allowScreenShare: liveForm.allowScreenShare,
          allowChat: liveForm.allowChat,
        },
        status: 'live',
      });
      router.push(`/learn/talks/${data.event.id}`);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
      setSubmitting(false);
    }
  };

  const handleSubmitWebinar = async (status: 'draft' | 'scheduled' | 'published') => {
    setSubmitting(true);
    try {
      const dateStr = wForm.date || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const startsAt = new Date(`${dateStr}T${wForm.startTime}:00`);
      const endsAt = new Date(`${dateStr}T${wForm.endTime}:00`);

      const { data } = await apiPost<{ event: { id: string } }>('/api/learn/events', {
        eventType: 'webinar',
        title: wForm.title.trim(),
        description: wForm.description.trim(),
        category: wForm.category,
        topic: wForm.topic,
        audienceTag: wForm.audienceTag,
        isWorkshop: wForm.isWorkshop,
        organization: wForm.organization || undefined,
        organizerEmail: wForm.organizerEmail || user.email,
        organizerBio: wForm.organizerBio || undefined,
        coHosts: wForm.coHosts.split(',').map((s) => s.trim()).filter(Boolean),
        promoters: wForm.promoters.split(',').map((s) => s.trim()).filter(Boolean),
        contactInfo: wForm.contactInfo || undefined,
        objectives: wForm.objectives.split('\n').map((s) => s.trim()).filter(Boolean),
        prerequisites: wForm.prerequisites.split(',').map((s) => s.trim()).filter(Boolean),
        agenda: wForm.agenda.split('\n').map((s) => s.trim()).filter(Boolean),
        tags: wForm.tags.split(',').map((s) => s.trim()).filter(Boolean),
        speakers: wForm.speakers
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [name, role] = line.split('-').map((s) => s.trim());
            return { name: name || line, role: role || 'Speaker' };
          }),
        coverImage: wForm.coverImage || undefined,
        promoVideoUrl: wForm.promoVideoUrl || undefined,
        language: wForm.language,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        timeZone: wForm.timeZone,
        registrationOpensAt: wForm.regOpens ? new Date(wForm.regOpens).toISOString() : undefined,
        registrationClosesAt: wForm.regCloses ? new Date(wForm.regCloses).toISOString() : undefined,
        accessType: wForm.accessType,
        maxParticipants: Number(wForm.maxParticipants) || 100,
        registrationRequired: wForm.registrationRequired,
        approvalRequired: wForm.approvalRequired,
        studentOnly: wForm.studentOnly,
        requiredSkills: wForm.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        allowedOrganizations: wForm.allowedOrganizations.split(',').map((s) => s.trim()).filter(Boolean),
        customQuestions: wForm.customQuestions.split('\n').map((s) => s.trim()).filter(Boolean),
        terms: wForm.terms || undefined,
        attendanceRequirement: wForm.attendanceRequirement || undefined,
        waitlistEnabled: wForm.waitlistEnabled,
        status,
      });

      router.push(`/learn/talks/${data.event.id}`);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
      setSubmitting(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await apiPost<{ id: string }>('/api/learn/courses', {
        title: cForm.title.trim(),
        description: cForm.description.trim(),
        category: cForm.category,
        level: cForm.level,
        language: cForm.language,
        estimatedDuration: cForm.estimatedDuration,
        thumbnailUrl: cForm.thumbnailUrl || undefined,
        trailerUrl: cForm.trailerUrl || undefined,
        objectives: cForm.objectives.split('\n').map((s) => s.trim()).filter(Boolean),
        prerequisites: cForm.prerequisites.split(',').map((s) => s.trim()).filter(Boolean),
        isFree: cForm.isFree,
        price: cForm.isFree ? 0 : Number(cForm.price) || 0,
        refundPolicy: cForm.isFree ? undefined : cForm.refundPolicy,
        certificateEnabled: cForm.certificateEnabled,
        enrollmentLimit: Number(cForm.enrollmentLimit) || undefined,
        accessDurationDays: Number(cForm.accessDurationDays) || undefined,
        organization: cForm.organization || undefined,
        status: cForm.status,
        initialModuleTitle: cForm.initialModuleTitle,
        initialLessonTitle: cForm.initialLessonTitle,
      });
      router.push(`/learn/courses/${data.id}`);
    } catch (err) {
      setNotice({ type: 'error', message: errorMessage(err) });
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px var(--space-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Link href="/learn" className="btn btn-ghost btn-sm"><ArrowLeft size={14} /> Back to Learning</Link>
        {mode !== 'choose' && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setMode('choose')}>
            Switch Host Option
          </button>
        )}
      </div>

      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, marginBottom: 6 }}>Growly Host Center</h1>
      <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>
        Choose one of three dedicated workflows: instant Live Session, scheduled Webinar, or structured Course.
      </p>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      {/* 3 PRIMARY HOSTING OPTIONS */}
      {mode === 'choose' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <div className="card card-hoverable" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Radio size={28} style={{ color: 'var(--color-red)' }} />
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>1. Host Live</h2>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', flex: 1 }}>
              Start an immediate interactive LiveKit video session with camera, mic, screen share, and moderation controls.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setMode('live')}>Start Instant Live</button>
          </div>

          <div className="card card-hoverable" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Calendar size={28} style={{ color: 'var(--color-saffron)' }} />
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>2. Host Webinar</h2>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', flex: 1 }}>
              7-step scheduled event builder with visibility rules, custom registration questions, organizer dashboard, and time-gated live room.
            </p>
            <button type="button" className="btn btn-saffron btn-sm" onClick={() => setMode('webinar')}>Open Webinar Builder</button>
          </div>

          <div className="card card-hoverable" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <BookOpen size={28} style={{ color: 'var(--color-teal)' }} />
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>3. Create Course</h2>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', flex: 1 }}>
              Publish free or paid multi-module courses with lessons, quizzes, certificates, and Stripe test-mode verified checkout.
            </p>
            <button type="button" className="btn btn-teal btn-sm" onClick={() => setMode('course')}>Create Course</button>
          </div>
        </div>
      )}

      {/* 1. HOST LIVE */}
      {mode === 'live' && (
        <form onSubmit={handleStartLive} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}><Video size={18} /> Host Instant Live Session</h2>
          <input type="text" required minLength={3} className="form-input" placeholder="Live session title *" value={liveForm.title} onChange={(e) => setLiveForm((f) => ({ ...f, title: e.target.value }))} />
          <textarea rows={3} required minLength={10} className="form-input" placeholder="Session description *" value={liveForm.description} onChange={(e) => setLiveForm((f) => ({ ...f, description: e.target.value }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input type="text" className="form-input" placeholder="Category *" value={liveForm.category} onChange={(e) => setLiveForm((f) => ({ ...f, category: e.target.value }))} />
            <input type="text" className="form-input" placeholder="Organization (optional)" value={liveForm.organization} onChange={(e) => setLiveForm((f) => ({ ...f, organization: e.target.value }))} />
            <select className="form-input" value={liveForm.accessType} onChange={(e) => setLiveForm((f) => ({ ...f, accessType: e.target.value as 'public' | 'restricted' }))}>
              <option value="public">Public (discoverable)</option>
              <option value="restricted">Restricted (approved/invited)</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
            <label><input type="checkbox" checked={liveForm.requireCamera} onChange={(e) => setLiveForm((f) => ({ ...f, requireCamera: e.target.checked }))} /> Require camera</label>
            <label><input type="checkbox" checked={liveForm.requireMic} onChange={(e) => setLiveForm((f) => ({ ...f, requireMic: e.target.checked }))} /> Require mic</label>
            <label><input type="checkbox" checked={liveForm.allowScreenShare} onChange={(e) => setLiveForm((f) => ({ ...f, allowScreenShare: e.target.checked }))} /> Allow screen sharing</label>
            <label><input type="checkbox" checked={liveForm.allowChat} onChange={(e) => setLiveForm((f) => ({ ...f, allowChat: e.target.checked }))} /> Allow chat</label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Starting Live Room…' : 'Go Live Now'}
            </button>
          </div>
        </form>
      )}

      {/* 2. HOST WEBINAR — 7 STEPS */}
      {mode === 'webinar' && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>Host Webinar — Step {step} of 7</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} type="button" className={`chip ${step === n ? 'selected' : ''}`} onClick={() => setStep(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 1 — Organizer Information</strong>
              <input type="text" className="form-input" value={`${user.name} (Host)`} disabled />
              <input type="text" className="form-input" placeholder="Company or Institution" value={wForm.organization} onChange={(e) => setWForm((f) => ({ ...f, organization: e.target.value }))} />
              <input type="email" className="form-input" placeholder="Organizer email" value={wForm.organizerEmail || user.email} onChange={(e) => setWForm((f) => ({ ...f, organizerEmail: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Co-hosts (comma-separated)" value={wForm.coHosts} onChange={(e) => setWForm((f) => ({ ...f, coHosts: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Promoter / Marketing partners" value={wForm.promoters} onChange={(e) => setWForm((f) => ({ ...f, promoters: e.target.value }))} />
              <textarea rows={2} className="form-input" placeholder="Organizer introduction / bio" value={wForm.organizerBio} onChange={(e) => setWForm((f) => ({ ...f, organizerBio: e.target.value }))} />
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 2 — Webinar Details</strong>
              <input type="text" className="form-input" placeholder="Webinar title *" value={wForm.title} onChange={(e) => setWForm((f) => ({ ...f, title: e.target.value }))} />
              <textarea rows={3} className="form-input" placeholder="Detailed description *" value={wForm.description} onChange={(e) => setWForm((f) => ({ ...f, description: e.target.value }))} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <input type="text" className="form-input" placeholder="Category" value={wForm.category} onChange={(e) => setWForm((f) => ({ ...f, category: e.target.value }))} />
                <input type="text" className="form-input" placeholder="Topic" value={wForm.topic} onChange={(e) => setWForm((f) => ({ ...f, topic: e.target.value }))} />
                <select className="form-input" value={wForm.audienceTag} onChange={(e) => setWForm((f) => ({ ...f, audienceTag: e.target.value as typeof wForm.audienceTag }))}>
                  <option value="professional">Professional</option>
                  <option value="technical">Technical</option>
                  <option value="student">Student</option>
                  <option value="general">General</option>
                </select>
              </div>
              <textarea rows={2} className="form-input" placeholder="Learning objectives (one per line)" value={wForm.objectives} onChange={(e) => setWForm((f) => ({ ...f, objectives: e.target.value }))} />
              <textarea rows={2} className="form-input" placeholder="Agenda items (one per line)" value={wForm.agenda} onChange={(e) => setWForm((f) => ({ ...f, agenda: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Speakers (e.g. Priya Nair - Principal Engineer)" value={wForm.speakers} onChange={(e) => setWForm((f) => ({ ...f, speakers: e.target.value }))} />
              <label style={{ fontSize: 13 }}><input type="checkbox" checked={wForm.isWorkshop} onChange={(e) => setWForm((f) => ({ ...f, isWorkshop: e.target.checked }))} /> Hands-on Workshop</label>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 3 — Scheduling</strong>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <input type="date" className="form-input" value={wForm.date} onChange={(e) => setWForm((f) => ({ ...f, date: e.target.value }))} />
                <input type="time" className="form-input" value={wForm.startTime} onChange={(e) => setWForm((f) => ({ ...f, startTime: e.target.value }))} />
                <input type="time" className="form-input" value={wForm.endTime} onChange={(e) => setWForm((f) => ({ ...f, endTime: e.target.value }))} />
              </div>
              <input type="text" className="form-input" placeholder="Time zone" value={wForm.timeZone} onChange={(e) => setWForm((f) => ({ ...f, timeZone: e.target.value }))} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Registration Opens</label>
                  <input type="datetime-local" className="form-input" value={wForm.regOpens} onChange={(e) => setWForm((f) => ({ ...f, regOpens: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Registration Closes</label>
                  <input type="datetime-local" className="form-input" value={wForm.regCloses} onChange={(e) => setWForm((f) => ({ ...f, regCloses: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 4 — Audience & Visibility</strong>
              <select className="form-input" value={wForm.accessType} onChange={(e) => setWForm((f) => ({ ...f, accessType: e.target.value as typeof wForm.accessType }))}>
                <option value="public">Public — anyone can discover & register</option>
                <option value="restricted">Restricted — only invited/approved users</option>
                <option value="limited_seat">Limited-seat — closes at max capacity</option>
                <option value="selected_attendee">Selected-attendee — organizer approves registrations</option>
                <option value="followers_only">Followers-only — only your followers can register</option>
              </select>
              <div className="form-group">
                <label className="form-label">Maximum Participants</label>
                <input type="number" min={1} max={10000} className="form-input" value={wForm.maxParticipants} onChange={(e) => setWForm((f) => ({ ...f, maxParticipants: Number(e.target.value) }))} />
              </div>
            </div>
          )}

          {step === 5 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 5 — Registration Conditions</strong>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
                <label><input type="checkbox" checked={wForm.registrationRequired} onChange={(e) => setWForm((f) => ({ ...f, registrationRequired: e.target.checked }))} /> Registration required</label>
                <label><input type="checkbox" checked={wForm.approvalRequired} onChange={(e) => setWForm((f) => ({ ...f, approvalRequired: e.target.checked }))} /> Organizer approval required</label>
                <label><input type="checkbox" checked={wForm.studentOnly} onChange={(e) => setWForm((f) => ({ ...f, studentOnly: e.target.checked }))} /> Student-only eligibility</label>
                <label><input type="checkbox" checked={wForm.waitlistEnabled} onChange={(e) => setWForm((f) => ({ ...f, waitlistEnabled: e.target.checked }))} /> Enable waitlist</label>
              </div>
              <textarea rows={2} className="form-input" placeholder="Custom registration questions (one per line)" value={wForm.customQuestions} onChange={(e) => setWForm((f) => ({ ...f, customQuestions: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Required skills (comma-separated)" value={wForm.requiredSkills} onChange={(e) => setWForm((f) => ({ ...f, requiredSkills: e.target.value }))} />
            </div>
          )}

          {step === 6 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 6 — Promotion</strong>
              <input type="url" className="form-input" placeholder="Promotional poster URL (optional)" value={wForm.coverImage} onChange={(e) => setWForm((f) => ({ ...f, coverImage: e.target.value }))} />
              <input type="url" className="form-input" placeholder="Promotional video URL (optional)" value={wForm.promoVideoUrl} onChange={(e) => setWForm((f) => ({ ...f, promoVideoUrl: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Tags (comma-separated)" value={wForm.tags} onChange={(e) => setWForm((f) => ({ ...f, tags: e.target.value }))} />
            </div>
          )}

          {step === 7 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <strong>Step 7 — Preview & Publish</strong>
              <div style={{ padding: 16, borderRadius: 10, background: 'var(--color-bg-secondary)', fontSize: 13 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{wForm.title || '(Untitled Webinar)'}</div>
                <p style={{ marginTop: 6 }}>{wForm.description || '(No description yet)'}</p>
                <div style={{ marginTop: 8, color: 'var(--color-text-muted)' }}>
                  Access: <strong>{wForm.accessType}</strong> · Max seats: <strong>{wForm.maxParticipants}</strong> · Language: <strong>{wForm.language}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline btn-sm" disabled={submitting} onClick={() => void handleSubmitWebinar('draft')}>Save as Draft</button>
                <button type="button" className="btn btn-outline btn-sm" disabled={submitting} onClick={() => void handleSubmitWebinar('scheduled')}>Schedule</button>
                <button type="button" className="btn btn-primary btn-sm" disabled={submitting} onClick={() => void handleSubmitWebinar('published')}>
                  <Check size={14} /> Publish Immediately
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={step <= 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>Previous</button>
            {step < 7 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setStep((s) => Math.min(7, s + 1))}>Next Step →</button>
            )}
          </div>
        </div>
      )}

      {/* 3. CREATE COURSE */}
      {mode === 'course' && (
        <form onSubmit={handleCreateCourse} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}><BookOpen size={18} /> Create Free or Paid Course</h2>
          <input type="text" required minLength={3} className="form-input" placeholder="Course title *" value={cForm.title} onChange={(e) => setCForm((f) => ({ ...f, title: e.target.value }))} />
          <textarea rows={3} required minLength={10} className="form-input" placeholder="Course description *" value={cForm.description} onChange={(e) => setCForm((f) => ({ ...f, description: e.target.value }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input type="text" className="form-input" placeholder="Category" value={cForm.category} onChange={(e) => setCForm((f) => ({ ...f, category: e.target.value }))} />
            <select className="form-input" value={cForm.level} onChange={(e) => setCForm((f) => ({ ...f, level: e.target.value as typeof cForm.level }))}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="expert">Expert</option>
            </select>
            <input type="text" className="form-input" placeholder="Estimated duration" value={cForm.estimatedDuration} onChange={(e) => setCForm((f) => ({ ...f, estimatedDuration: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <select className="form-input" value={cForm.isFree ? 'free' : 'paid'} onChange={(e) => setCForm((f) => ({ ...f, isFree: e.target.value === 'free' }))}>
              <option value="free">Free Course</option>
              <option value="paid">Paid Course (Stripe Verified)</option>
            </select>
            {!cForm.isFree && (
              <input type="number" min={50} className="form-input" placeholder="Price (INR)" value={cForm.price} onChange={(e) => setCForm((f) => ({ ...f, price: Number(e.target.value) }))} />
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input type="text" className="form-input" placeholder="First Module Title" value={cForm.initialModuleTitle} onChange={(e) => setCForm((f) => ({ ...f, initialModuleTitle: e.target.value }))} />
            <input type="text" className="form-input" placeholder="First Lesson Title" value={cForm.initialLessonTitle} onChange={(e) => setCForm((f) => ({ ...f, initialLessonTitle: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              Upload Course Video (.mp4 / .webm, max 12 MB)
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setNotice({ type: 'success', message: 'Uploading course video to persistent storage…' });
                  const fd = new FormData();
                  fd.append('file', file);
                  const res = await fetch('/api/media/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
                  const json = await res.json();
                  if (res.ok && json.success && json.data?.url) {
                    setCForm((f) => ({ ...f, trailerUrl: json.data.url }));
                    setNotice({ type: 'success', message: `Video uploaded: ${file.name}` });
                  } else {
                    setNotice({ type: 'error', message: json?.error?.message || 'Video upload failed.' });
                  }
                }}
              />
            </label>
            {(cForm as { trailerUrl?: string }).trailerUrl && (
              <span style={{ fontSize: 12, color: 'var(--color-teal)', fontWeight: 600 }}>
                ✓ Video attached
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="submit" className="btn btn-teal" disabled={submitting}>
              {submitting ? 'Creating Course…' : 'Create & Open Course Studio'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function HostCenterPage() {
  return (
    <AppShell>
      <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Loading Host Center…</div>}>
        <HostCenterContent />
      </Suspense>
    </AppShell>
  );
}
