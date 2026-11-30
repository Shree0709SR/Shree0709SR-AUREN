'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  MapPin, Star, Zap, MessageSquare, UserPlus, Share2, MoreHorizontal,
  Award, Briefcase, GraduationCap, Globe, Twitter, Linkedin, Edit2,
  CheckCircle, TrendingUp, ChevronRight, ExternalLink, Clock, Users,
  BookOpen, Calendar, Shield
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockUsers, mockPosts, mockCourses } from '@/lib/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/lib/utils';
import SwapRequestModal from '@/components/skills/SwapRequestModal';
import styles from './page.module.css';

const experience = [
  { title: 'Senior Full-Stack Engineer', company: 'Flipkart', period: 'Jan 2023 – Present', desc: 'Leading frontend architecture for seller portal. React, TypeScript, GraphQL.' },
  { title: 'Software Engineer', company: 'Infosys', period: 'Jun 2020 – Dec 2022', desc: 'Built microservices for banking clients. Node.js, AWS, PostgreSQL.' },
];

const education = [
  { degree: 'B.Tech Computer Science', institute: 'NIT Trichy', period: '2016 – 2020', grade: '8.9 CGPA' },
];

const certificates = [
  { name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: 'Sep 2024', badge: '☁️' },
  { name: 'Google UX Design Certificate', issuer: 'Google / Coursera', date: 'Mar 2024', badge: '🎨' },
  { name: 'React Advanced Patterns', issuer: 'Epic React', date: 'Jan 2024', badge: '⚛️' },
];

const portfolio = [
  { name: 'Farmly — AgriTech Platform', desc: 'A real-time crop management system for Indian farmers. React, AWS IoT, ML.', tags: ['React', 'AWS', 'IoT'], link: '#' },
  { name: 'Hunar Swap Algorithm', desc: 'Graph-based matching algorithm for skill swaps. 94% satisfaction rate.', tags: ['Python', 'Graph Theory'], link: '#' },
  { name: 'Design System Kit', desc: 'Open-source Figma kit with 300+ components for Indian product teams.', tags: ['Figma', 'Design Systems'], link: '#' },
];

const reviews = [
  { from: mockUsers[1], rating: 5, text: 'Priya explained React hooks in the most clear way. I finally understand useCallback and useMemo. Would swap again!', date: '3 days ago' },
  { from: mockUsers[2], rating: 5, text: 'Amazing teacher. Very patient, structured session, and shared resources after. Best swap I\'ve done on Hunar.', date: '1 week ago' },
  { from: mockUsers[3], rating: 4, text: 'Great session on TypeScript generics. Very knowledgeable. Would recommend to anyone at intermediate level.', date: '2 weeks ago' },
];

const profileTabs = ['About', 'Skills', 'Portfolio', 'Experience', 'Reviews', 'Posts'];

export default function ProfilePage() {
  const params = useParams();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('About');
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [following, setFollowing] = useState(false);

  // Find the user — fallback to first mock user
  const profileUser = mockUsers.find(u => u.id === params.username) ?? mockUsers[0];
  const isOwnProfile = currentUser?.id === profileUser.id;
  const userPosts = mockPosts.filter(p => p.author.id === profileUser.id);

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Cover */}
        <div className={styles.cover}>
          <div className={styles.coverGradient} />
          {isOwnProfile && (
            <button className={styles.editCoverBtn}><Edit2 size={14} /> Edit cover</button>
          )}
        </div>

        <div className={styles.inner}>
          {/* Profile header */}
          <div className={styles.profileHeader}>
            <div className={styles.avatarWrap}>
              <div className={`avatar avatar-2xl ${styles.profileAvatar}`} style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '40px' }}>
                {profileUser.initials}
              </div>
              {profileUser.online && <div className={styles.onlineBadge} />}
              {isOwnProfile && (
                <button className={styles.editAvatarBtn}><Edit2 size={12} /></button>
              )}
            </div>

            <div className={styles.profileInfo}>
              <div className={styles.nameRow}>
                <h1 className={styles.name}>{profileUser.name}</h1>
                {profileUser.isVerified && (
                  <span className={styles.verifiedBadge}>
                    <CheckCircle size={18} /> Verified
                  </span>
                )}
                <span className="badge badge-primary">{profileUser.level}</span>
              </div>
              <p className={styles.headline}>{profileUser.headline}</p>
              <div className={styles.metaRow}>
                <span><MapPin size={14} /> {profileUser.city}</span>
                <span><Clock size={14} /> Responds within 2 hours</span>
                <span><Globe size={14} /> hunar.in/{profileUser.id}</span>
              </div>
              <div className={styles.statsRow}>
                <div className={styles.stat}><strong>⭐ {profileUser.rating}</strong><span>Rating</span></div>
                <div className={styles.statDiv} />
                <div className={styles.stat}><strong>{profileUser.reviews}</strong><span>Reviews</span></div>
                <div className={styles.statDiv} />
                <div className={styles.stat}><strong>{profileUser.swapsDone}</strong><span>Swaps done</span></div>
                <div className={styles.statDiv} />
                <div className={styles.stat}><strong>12</strong><span>Courses</span></div>
                <div className={styles.statDiv} />
                <div className={styles.stat}><strong>2.4K</strong><span>Followers</span></div>
              </div>
            </div>

            <div className={styles.profileActions}>
              {isOwnProfile ? (
                <>
                  <Link href="/settings/profile" className="btn btn-outline">
                    <Edit2 size={15} /> Edit profile
                  </Link>
                  <button className="btn btn-primary">
                    <Zap size={15} /> Offer a swap
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={`btn ${following ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => setFollowing(f => !f)}
                  >
                    <UserPlus size={15} /> {following ? 'Following' : 'Follow'}
                  </button>
                  <button
                    className="btn btn-saffron"
                    onClick={() => setShowSwapModal(true)}
                  >
                    <Zap size={15} /> Request Swap
                  </button>
                  <Link href={ROUTES.messages} className="btn btn-outline">
                    <MessageSquare size={15} /> Message
                  </Link>
                  <div className={styles.moreActions}>
                    <button className="btn btn-ghost"><MoreHorizontal size={18} /></button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* AI match reason (only if viewing someone else) */}
          {!isOwnProfile && profileUser.matchReason && (
            <div className={styles.matchBanner}>
              <Zap size={16} style={{ color: 'var(--color-saffron)', flexShrink: 0 }} />
              <div>
                <strong>AI Match</strong> — {profileUser.matchReason}
              </div>
              <span className="badge badge-saffron">98% match</span>
            </div>
          )}

          <div className={styles.bodyGrid}>
            {/* Left column */}
            <div className={styles.leftCol}>
              {/* Quick info */}
              <div className={`${styles.infoCard} card`}>
                <h3 className={styles.cardTitle}>Quick info</h3>
                {[
                  { icon: <Zap size={15} style={{ color: 'var(--color-saffron)' }} />, label: 'Swap credits', value: '8 credits available' },
                  { icon: <Shield size={15} style={{ color: 'var(--color-teal)' }} />, label: 'Identity', value: 'Aadhaar + PAN verified' },
                  { icon: <Users size={15} style={{ color: 'var(--color-primary)' }} />, label: 'Preferred method', value: 'Video call · Chat' },
                  { icon: <Globe size={15} style={{ color: 'var(--color-primary)' }} />, label: 'Languages', value: 'English, Hindi, Tamil' },
                  { icon: <Calendar size={15} style={{ color: 'var(--color-teal)' }} />, label: 'Availability', value: 'Weekends + Evenings' },
                ].map(item => (
                  <div key={item.label} className={styles.infoRow}>
                    {item.icon}
                    <div>
                      <div className={styles.infoLabel}>{item.label}</div>
                      <div className={styles.infoValue}>{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Teaches */}
              <div className={`${styles.infoCard} card`}>
                <h3 className={styles.cardTitle}>Teaches</h3>
                <div className={styles.chipGrid}>
                  {profileUser.teaches.map(s => (
                    <span key={s} className="chip" style={{ background: 'var(--color-primary-subtle)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>{s}</span>
                  ))}
                </div>
              </div>

              {/* Wants to learn */}
              <div className={`${styles.infoCard} card`}>
                <h3 className={styles.cardTitle}>Wants to learn</h3>
                <div className={styles.chipGrid}>
                  {profileUser.wants.map(s => (
                    <span key={s} className="chip" style={{ background: 'var(--color-saffron-subtle)', borderColor: 'var(--color-saffron)', color: 'var(--color-saffron-dark)' }}>{s}</span>
                  ))}
                </div>
              </div>

              {/* Social links */}
              <div className={`${styles.infoCard} card`}>
                <h3 className={styles.cardTitle}>Links</h3>
                {[
                  { icon: <Linkedin size={15} />, label: 'LinkedIn', url: '#' },
                  { icon: <Twitter size={15} />, label: 'Twitter / X', url: '#' },
                  { icon: <Globe size={15} />, label: 'Website', url: '#' },
                  { icon: <ExternalLink size={15} />, label: 'GitHub', url: '#' },
                ].map(l => (
                  <a key={l.label} href={l.url} className={styles.socialRow}>
                    {l.icon} <span>{l.label}</span>
                    <ExternalLink size={12} style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }} />
                  </a>
                ))}
              </div>
            </div>

            {/* Right main content */}
            <div className={styles.mainCol}>
              {/* Profile tabs */}
              <div className="tabs" style={{ marginBottom: 24 }}>
                {profileTabs.map(tab => (
                  <button key={tab} className={`tab-item ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                    {tab}
                  </button>
                ))}
              </div>

              {/* About */}
              {activeTab === 'About' && (
                <div className={styles.tabContent}>
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><TrendingUp size={16} /> About</h3>
                    <p style={{ lineHeight: 1.7, color: 'var(--color-text-secondary)', fontSize: '15px' }}>
                      Full-stack engineer with 6+ years of experience building scalable products for millions of users. 
                      Passionate about teaching and have mentored 50+ students through Hunar swaps. 
                      I believe the best way to master a skill is to teach it — that's why I love Hunar.
                      Currently exploring machine learning and would love to swap my React/TypeScript expertise for ML fundamentals.
                    </p>
                  </div>

                  {/* Certificates */}
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><Award size={16} /> Certificates</h3>
                    {certificates.map((c, i) => (
                      <div key={i} className={styles.certRow}>
                        <div className={styles.certBadge}>{c.badge}</div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{c.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{c.issuer} · {c.date}</div>
                        </div>
                        <span className="badge badge-teal" style={{ marginLeft: 'auto', flexShrink: 0 }}>Verified</span>
                      </div>
                    ))}
                  </div>

                  {/* Experience */}
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><Briefcase size={16} /> Experience</h3>
                    {experience.map((e, i) => (
                      <div key={i} className={styles.expRow}>
                        <div className={styles.expIcon}><Briefcase size={16} /></div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{e.title}</div>
                          <div style={{ fontSize: '13px', color: 'var(--color-primary)', fontWeight: 600 }}>{e.company}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '2px 0 6px' }}>{e.period}</div>
                          <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>{e.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Education */}
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><GraduationCap size={16} /> Education</h3>
                    {education.map((e, i) => (
                      <div key={i} className={styles.expRow}>
                        <div className={styles.expIcon}><GraduationCap size={16} /></div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{e.degree}</div>
                          <div style={{ fontSize: '13px', color: 'var(--color-primary)', fontWeight: 600 }}>{e.institute}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 2 }}>{e.period} · {e.grade}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills */}
              {activeTab === 'Skills' && (
                <div className={styles.tabContent}>
                  {[
                    { title: 'What I teach', skills: profileUser.teaches, color: 'primary', desc: 'Expert level · Available for swaps' },
                    { title: 'What I want to learn', skills: profileUser.wants, color: 'saffron', desc: 'Open to swaps for these skills' },
                  ].map(section => (
                    <div key={section.title} className={`${styles.section} card`}>
                      <h3 className={styles.sectionTitle}><Zap size={16} /> {section.title}</h3>
                      <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: 16 }}>{section.desc}</p>
                      <div className={styles.skillBars}>
                        {section.skills.map((skill, i) => (
                          <div key={skill} className={styles.skillBar}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                              <span style={{ fontSize: '14px', fontWeight: 600 }}>{skill}</span>
                              <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{['Expert', 'Expert', 'Advanced', 'Advanced', 'Intermediate'][i % 5]}</span>
                            </div>
                            <div className="progress-bar">
                              <div
                                className={`progress-fill ${section.color === 'primary' ? 'progress-primary' : 'progress-saffron'}`}
                                style={{ width: `${[95, 88, 75, 70, 60][i % 5]}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Portfolio */}
              {activeTab === 'Portfolio' && (
                <div className={styles.tabContent}>
                  <div className={styles.portfolioGrid}>
                    {portfolio.map((p, i) => (
                      <div key={i} className={`${styles.portfolioCard} card card-hoverable`}>
                        <div className={styles.portfolioThumb}>
                          <BookOpen size={24} style={{ color: 'rgba(255,255,255,0.8)' }} />
                        </div>
                        <div style={{ padding: 16 }}>
                          <h4 style={{ fontWeight: 700, marginBottom: 6 }}>{p.name}</h4>
                          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: 10 }}>{p.desc}</p>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                            {p.tags.map(t => <span key={t} className="chip" style={{ fontSize: '11px' }}>{t}</span>)}
                          </div>
                          <a href={p.link} className={styles.portfolioLink}>
                            View project <ExternalLink size={12} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience tab */}
              {activeTab === 'Experience' && (
                <div className={styles.tabContent}>
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><Briefcase size={16} /> Work experience</h3>
                    {experience.map((e, i) => (
                      <div key={i} className={styles.expRow}>
                        <div className={styles.expIcon}><Briefcase size={16} /></div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '15px' }}>{e.title}</div>
                          <div style={{ fontSize: '14px', color: 'var(--color-primary)', fontWeight: 600, marginBottom: 2 }}>{e.company}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 8 }}>{e.period}</div>
                          <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>{e.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={`${styles.section} card`}>
                    <h3 className={styles.sectionTitle}><GraduationCap size={16} /> Education</h3>
                    {education.map((e, i) => (
                      <div key={i} className={styles.expRow}>
                        <div className={styles.expIcon}><GraduationCap size={16} /></div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '15px' }}>{e.degree}</div>
                          <div style={{ fontSize: '14px', color: 'var(--color-primary)', fontWeight: 600, marginBottom: 2 }}>{e.institute}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{e.period} · {e.grade}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews */}
              {activeTab === 'Reviews' && (
                <div className={styles.tabContent}>
                  {/* Rating overview */}
                  <div className={`${styles.ratingOverview} card`}>
                    <div className={styles.ratingBig}>
                      <div className={styles.ratingNum}>{profileUser.rating}</div>
                      <div className={styles.ratingStars}>
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={20} fill={s <= Math.round(profileUser.rating) ? 'var(--color-saffron)' : 'var(--color-border)'} stroke="none" />
                        ))}
                        <span style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>({profileUser.reviews} reviews)</span>
                      </div>
                    </div>
                    <div className={styles.ratingBars}>
                      {[
                        { stars: 5, pct: 85 },
                        { stars: 4, pct: 10 },
                        { stars: 3, pct: 3 },
                        { stars: 2, pct: 1 },
                        { stars: 1, pct: 1 },
                      ].map(r => (
                        <div key={r.stars} className={styles.ratingBarRow}>
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', width: 12 }}>{r.stars}</span>
                          <Star size={12} fill="var(--color-saffron)" stroke="none" />
                          <div className="progress-bar" style={{ flex: 1 }}>
                            <div className="progress-fill progress-saffron" style={{ width: `${r.pct}%` }} />
                          </div>
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', width: 28 }}>{r.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {reviews.map((r, i) => (
                    <div key={i} className={`${styles.reviewCard} card`}>
                      <div className={styles.reviewHeader}>
                        <div className="avatar avatar-sm" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '11px' }}>{r.from.initials}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{r.from.name}</div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: 2 }}>
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} size={12} fill={s <= r.rating ? 'var(--color-saffron)' : 'var(--color-border)'} stroke="none" />
                              ))}
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{r.date}</span>
                          </div>
                        </div>
                      </div>
                      <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6, marginTop: 10 }}>"{r.text}"</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Posts */}
              {activeTab === 'Posts' && (
                <div className={styles.tabContent}>
                  {userPosts.length > 0 ? (
                    userPosts.map(post => (
                      <div key={post.id} className={`${styles.section} card`}>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 8 }}>{post.time}</div>
                        <p style={{ fontSize: '14px', color: 'var(--color-text)', lineHeight: 1.7 }}>{post.content}</p>
                        {post.tags && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                            {post.tags.map(t => <span key={t} style={{ fontSize: '12px', color: 'var(--color-primary)' }}>#{t}</span>)}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          <span>❤️ {post.likes}</span>
                          <span>💬 {post.comments}</span>
                          <span>↗️ {post.shares}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
                      <div style={{ fontSize: '40px', marginBottom: 12 }}>📝</div>
                      <p>No posts yet</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Swap request modal */}
      {showSwapModal && (
        <SwapRequestModal
          targetUser={profileUser}
          onClose={() => setShowSwapModal(false)}
        />
      )}
    </AppShell>
  );
}
