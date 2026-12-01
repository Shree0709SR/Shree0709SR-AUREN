'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search, X, Users, BookOpen, Zap, Calendar,
  TrendingUp, MapPin, SlidersHorizontal
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { mockUsers, mockCourses, mockWebinars, mockPosts } from '@/lib/mockData';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

type SearchTab = 'all' | 'people' | 'skills' | 'courses' | 'events' | 'posts';

const trendingSearches = ['React hooks', 'Machine Learning', 'Figma basics', 'AWS S3', 'Product Management', 'TypeScript', 'Python', 'System Design'];
const recentSearches = ['Priya Nair', 'React useCallback', 'Figma masterclass'];

const allSkills = [
  { name: 'React', teachers: 142, learners: 328, trending: true },
  { name: 'Machine Learning', teachers: 87, learners: 412, trending: true },
  { name: 'Figma', teachers: 203, learners: 275, trending: false },
  { name: 'AWS', teachers: 56, learners: 189, trending: true },
  { name: 'Python', teachers: 198, learners: 356, trending: false },
  { name: 'TypeScript', teachers: 134, learners: 221, trending: true },
  { name: 'Product Management', teachers: 44, learners: 167, trending: false },
  { name: 'Node.js', teachers: 112, learners: 198, trending: false },
];

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams?.get('q') ?? '');
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urlQuery = searchParams?.get('q');
    inputRef.current?.focus();
    if (!urlQuery) return;
    const timeout = window.setTimeout(() => setQuery(urlQuery), 0);
    return () => window.clearTimeout(timeout);
  }, [searchParams]);

  const handleSearch = (q: string) => {
    setQuery(q);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const filteredUsers = mockUsers.filter(u =>
    !query || u.name.toLowerCase().includes(query.toLowerCase()) ||
    u.teaches.some(s => s.toLowerCase().includes(query.toLowerCase())) ||
    u.wants.some(s => s.toLowerCase().includes(query.toLowerCase()))
  );

  const filteredSkills = allSkills.filter(s =>
    !query || s.name.toLowerCase().includes(query.toLowerCase())
  );

  const filteredCourses = mockCourses.filter(c =>
    !query || c.title.toLowerCase().includes(query.toLowerCase()) ||
    c.instructor.name.toLowerCase().includes(query.toLowerCase())
  );

  const filteredEvents = mockWebinars.filter(w =>
    !query || w.title.toLowerCase().includes(query.toLowerCase()) ||
    w.host.name.toLowerCase().includes(query.toLowerCase())
  );

  const filteredPosts = mockPosts.filter(p =>
    !query || p.content.toLowerCase().includes(query.toLowerCase()) ||
    p.author.name.toLowerCase().includes(query.toLowerCase()) ||
    p.tags?.some(t => t.toLowerCase().includes(query.toLowerCase()))
  );

  const totalResults = filteredUsers.length + filteredSkills.length + filteredCourses.length + filteredEvents.length;

  const tabs: { id: SearchTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: totalResults },
    { id: 'people', label: 'People', count: filteredUsers.length },
    { id: 'skills', label: 'Skills', count: filteredSkills.length },
    { id: 'courses', label: 'Courses', count: filteredCourses.length },
    { id: 'events', label: 'Events', count: filteredEvents.length },
    { id: 'posts', label: 'Posts', count: filteredPosts.length },
  ];

  return (
    <div className={styles.page}>
      {/* Search bar */}
      <div className={styles.searchBar}>
        <div className={styles.searchInner}>
          <div className={styles.searchInput}>
            <Search size={18} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search people, skills, courses, events…"
              className={styles.input}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch(query)}
            />
            {query && (
              <button className={styles.clearBtn} onClick={() => { setQuery(''); router.push('/search'); }}>
                <X size={16} />
              </button>
            )}
          </div>
          <button className={`btn btn-primary ${styles.searchBtn}`} onClick={() => handleSearch(query)}>
            Search
          </button>
          <button className={`${styles.filterToggle} ${showFilters ? styles.filterToggleActive : ''}`} onClick={() => setShowFilters(f => !f)}>
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className={styles.filtersRow}>
            <select className="form-input" style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }} value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
              <option value="">All cities</option>
              <option>Bangalore</option><option>Mumbai</option><option>Delhi</option><option>Pune</option><option>Chennai</option><option>Hyderabad</option>
            </select>
            <select className="form-input" style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }} value={levelFilter} onChange={e => setLevelFilter(e.target.value)}>
              <option value="">All levels</option>
              <option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Expert</option>
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '13px', cursor: 'pointer' }}>
              <input type="checkbox" /> Online only
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '13px', cursor: 'pointer' }}>
              <input type="checkbox" /> Verified users
            </label>
            {(locationFilter || levelFilter) && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setLocationFilter(''); setLevelFilter(''); }}>
                <X size={13} /> Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      <div className={styles.inner}>
        {/* No query state */}
        {!query ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyLeft}>
              {/* Recent searches */}
              {recentSearches.length > 0 && (
                <div className={`${styles.suggestCard} card`}>
                  <h3 className={styles.suggestTitle}>Recent searches</h3>
                  {recentSearches.map(s => (
                    <button key={s} className={styles.suggestItem} onClick={() => handleSearch(s)}>
                      <Search size={14} style={{ color: 'var(--color-text-muted)' }} />
                      {s}
                      <X size={12} style={{ color: 'var(--color-text-muted)', marginLeft: 'auto' }} />
                    </button>
                  ))}
                </div>
              )}
              {/* Trending */}
              <div className={`${styles.suggestCard} card`}>
                <h3 className={styles.suggestTitle}><TrendingUp size={14} style={{ color: 'var(--color-teal)' }} /> Trending searches</h3>
                <div className={styles.trendingChips}>
                  {trendingSearches.map(s => (
                    <button key={s} className={styles.trendingChip} onClick={() => handleSearch(s)}>#{s}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.emptyRight}>
              <div className={`${styles.suggestCard} card`}>
                <h3 className={styles.suggestTitle}>Top skill swappers</h3>
                {mockUsers.slice(0, 4).map(u => (
                  <div key={u.id} className={styles.personRow}>
                    <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0 }}>{u.initials}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <Link href={ROUTES.profile(u.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{u.name}</Link>
                        {u.isVerified && <span className="verified-badge" style={{ marginLeft: 4 }}>✓</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{u.teaches[0]} → {u.wants[0]}</div>
                    </div>
                    <Link href={ROUTES.skillSwaps} className="btn btn-primary btn-sm">Swap</Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Results */}
            <div className={styles.resultsHeader}>
              <span className={styles.resultCount}>{totalResults} results for &quot;<strong>{query}</strong>&quot;</span>
            </div>

            {/* Tabs */}
            <div className={`${styles.tabs} scroll-x`}>
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                  {tab.count > 0 && <span className={styles.tabCount}>{tab.count}</span>}
                </button>
              ))}
            </div>

            <div className={styles.resultsGrid}>
              <div className={styles.resultsMain}>
                {/* People */}
                {(activeTab === 'all' || activeTab === 'people') && filteredUsers.length > 0 && (
                  <div className={styles.resultSection}>
                    <h2 className={styles.sectionTitle}><Users size={16} /> People</h2>
                    <div className={styles.peopleGrid}>
                      {filteredUsers.map(u => (
                        <div key={u.id} className={`${styles.personCard} card card-hoverable`}>
                          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                            <Link href={ROUTES.profile(u.id)}>
                              <div className="avatar avatar-lg" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 800, fontSize: '20px', flexShrink: 0 }}>{u.initials}</div>
                            </Link>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className={styles.personName}>
                                <Link href={ROUTES.profile(u.id)} style={{ color: 'inherit', textDecoration: 'none' }}>{u.name}</Link>
                                {u.isVerified && <span className="verified-badge">✓</span>}
                                {u.online && <span className={styles.onlineDot} />}
                              </div>
                              <div className={styles.personHeadline}>{u.headline}</div>
                              <div className={styles.personCity}><MapPin size={11} /> {u.city}</div>
                              <div className={styles.personSkills}>
                                <span className={styles.skillTeach}>Teaches: {u.teaches.slice(0, 2).join(', ')}</span>
                                <span className={styles.skillWant}>Wants: {u.wants[0]}</span>
                              </div>
                              <div className={styles.personStats}>
                                <span>⭐ {u.rating}</span>
                                <span>· {u.swapsDone} swaps</span>
                                <span>· {u.reviews} reviews</span>
                              </div>
                            </div>
                          </div>
                          <div className={styles.personActions}>
                            <Link href={ROUTES.profile(u.id)} className="btn btn-outline btn-sm">View profile</Link>
                            <Link href={ROUTES.skillSwaps} className="btn btn-saffron btn-sm"><Zap size={12} /> Swap</Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills */}
                {(activeTab === 'all' || activeTab === 'skills') && filteredSkills.length > 0 && (
                  <div className={styles.resultSection}>
                    <h2 className={styles.sectionTitle}><Zap size={16} /> Skills</h2>
                    <div className={styles.skillsGrid}>
                      {filteredSkills.map(skill => (
                        <button key={skill.name} className={`${styles.skillCard} card card-hoverable`} onClick={() => handleSearch(skill.name)}>
                          <div className={styles.skillName}>
                            {skill.name}
                            {skill.trending && <span className="badge badge-teal" style={{ fontSize: '10px' }}>Trending</span>}
                          </div>
                          <div className={styles.skillStats}>
                            <span>{skill.teachers} teachers</span>
                            <span>·</span>
                            <span>{skill.learners} learners</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Courses */}
                {(activeTab === 'all' || activeTab === 'courses') && filteredCourses.length > 0 && (
                  <div className={styles.resultSection}>
                    <h2 className={styles.sectionTitle}><BookOpen size={16} /> Courses</h2>
                    <div className={styles.courseList}>
                      {filteredCourses.map(c => (
                        <div key={c.id} className={`${styles.courseRow} card card-hoverable`}>
                          <div className={styles.courseThumbnail} style={{ background: `hsl(${parseInt(c.id.slice(-2), 36) % 360}, 60%, 50%)` }}>
                            <BookOpen size={24} style={{ color: 'white' }} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className={styles.courseTitle}>{c.title}</div>
                            <div className={styles.courseMeta}>by {c.instructor.name}</div>
                            <div className={styles.courseStats}>
                              <span>⭐ {c.rating}</span>
                              <span>· {c.students.toLocaleString('en-IN')} students</span>
                              <span>· {c.lessons} lessons</span>
                              <span className={`badge ${c.isFree ? 'badge-teal' : 'badge-saffron'}`} style={{ fontSize: '10px' }}>{c.isFree ? 'Free' : `₹${c.price}`}</span>
                            </div>
                          </div>
                          <Link href={ROUTES.courses} className="btn btn-outline btn-sm" style={{ flexShrink: 0 }}>Enrol</Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Events */}
                {(activeTab === 'all' || activeTab === 'events') && filteredEvents.length > 0 && (
                  <div className={styles.resultSection}>
                    <h2 className={styles.sectionTitle}><Calendar size={16} /> Events</h2>
                    <div className={styles.eventList}>
                      {filteredEvents.map(w => (
                        <div key={w.id} className={`${styles.eventRow} card card-hoverable`}>
                          <div className={styles.eventDate}>
                            {w.isLive ? <span className="badge badge-live">LIVE</span> : (
                              <>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-saffron)', textTransform: 'uppercase' }}>{w.date?.split(' ')[0]}</div>
                                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-primary)', lineHeight: 1 }}>{w.date?.split(' ')[1]}</div>
                              </>
                            )}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div className={styles.eventTitle}>{w.title}</div>
                            <div className={styles.eventMeta}>by {w.host.name} · {w.isLive ? `${w.viewerCount} watching` : w.time}</div>
                            <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                              <span className={`badge ${w.price === 0 ? 'badge-teal' : 'badge-saffron'}`}>{w.price === 0 ? 'Free' : `₹${w.price}`}</span>
                              {!w.isLive && <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{w.seatsLeft} seats left</span>}
                            </div>
                          </div>
                          <Link href={ROUTES.talks} className={`btn btn-sm ${w.isLive ? 'btn-primary' : 'btn-outline'}`} style={{ flexShrink: 0 }}>
                            {w.isLive ? '▶ Join now' : 'Register'}
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Posts */}
                {(activeTab === 'all' || activeTab === 'posts') && filteredPosts.length > 0 && (
                  <div className={styles.resultSection}>
                    <h2 className={styles.sectionTitle}>Posts</h2>
                    {filteredPosts.map(p => (
                      <Link key={p.id} href={`/home/post/${p.id}`} className={`${styles.postRow} card card-hoverable`}>
                        <div className="avatar avatar-md" style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 700, flexShrink: 0 }}>{p.author.initials}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '13px' }}>{p.author.name} · <span style={{ fontWeight: 400, color: 'var(--color-text-muted)' }}>{p.time}</span></div>
                          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>{p.content}</p>
                          {p.tags && <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{p.tags.map(t => <span key={t} style={{ fontSize: '11px', color: 'var(--color-primary)' }}>#{t}</span>)}</div>}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {totalResults === 0 && (
                  <div className={styles.noResults}>
                    <Search size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 16px' }} />
                    <h3>No results for &quot;{query}&quot;</h3>
                    <p>Try a different search, check your spelling, or browse trending skills.</p>
                    <div className={styles.trendingChips} style={{ justifyContent: 'center', marginTop: 20 }}>
                      {trendingSearches.slice(0, 4).map(s => <button key={s} className={styles.trendingChip} onClick={() => handleSearch(s)}>#{s}</button>)}
                    </div>
                  </div>
                )}
              </div>

              {/* Right sidebar */}
              <div className={styles.resultsSide}>
                <div className={`${styles.suggestCard} card`}>
                  <h3 className={styles.suggestTitle}>Refine by skill</h3>
                  {allSkills.slice(0, 6).map(s => (
                    <button key={s.name} className={styles.refineItem} onClick={() => handleSearch(s.name)}>
                      {s.name}
                      {s.trending && <TrendingUp size={12} style={{ color: 'var(--color-teal)', marginLeft: 'auto' }} />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <AppShell>
      <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Loading search…</div>}>
        <SearchContent />
      </Suspense>
    </AppShell>
  );
}
