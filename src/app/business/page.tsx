'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BarChart2, TrendingUp, Eye, MousePointer, Users, 
  Plus, Settings, ArrowRight, Target, Zap
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { ROUTES } from '@/lib/utils';
import styles from './page.module.css';

const campaigns = [
  {
    id: 'c1',
    name: 'React Bootcamp — Q4 Enrolment',
    status: 'active',
    budget: 10000,
    spent: 6450,
    impressions: 42000,
    clicks: 1890,
    conversions: 68,
    ctr: 4.5,
    cpc: 95,
    startDate: 'Nov 15',
    endDate: 'Dec 15',
  },
  {
    id: 'c2',
    name: 'AWS Certification Course',
    status: 'active',
    budget: 5000,
    spent: 2100,
    impressions: 18500,
    clicks: 740,
    conversions: 22,
    ctr: 4.0,
    cpc: 95,
    startDate: 'Nov 20',
    endDate: 'Dec 20',
  },
  {
    id: 'c3',
    name: 'Python Data Science Masterclass',
    status: 'paused',
    budget: 8000,
    spent: 8000,
    impressions: 55000,
    clicks: 2640,
    conversions: 95,
    ctr: 4.8,
    cpc: 84,
    startDate: 'Oct 1',
    endDate: 'Nov 1',
  },
];

const targetingOptions = [
  { label: 'Skills', desc: 'People who teach or want to learn specific skills', example: 'React, Python, Figma' },
  { label: 'Intent', desc: 'What users came to Hunar to do', example: 'Learn a skill, Swap skills, Find work' },
  { label: 'City', desc: 'Target specific Indian cities', example: 'Mumbai, Bangalore, Delhi' },
  { label: 'Role', desc: 'Student, Professional, Educator, etc.', example: 'Students, Working professionals' },
  { label: 'Experience level', desc: 'Beginner, Intermediate, Expert', example: 'Beginners seeking courses' },
];

export default function BusinessPage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'campaigns' | 'create' | 'targeting' | 'guidelines'>('dashboard');

  const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
  const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
  const avgCTR = (totalClicks / totalImpressions * 100).toFixed(1);

  return (
    <AppShell>
      <div className={styles.page}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInner}>
            <div>
              <div className={styles.headerBadge}>
                <span className="badge badge-primary">📢 Business</span>
              </div>
              <h1 className={styles.pageTitle}>Hunar Business</h1>
              <p className={styles.pageSubtitle}>Reach India's most skilled professionals with clearly labelled ads</p>
            </div>
            <button className="btn btn-primary">
              <Plus size={16} /> Create campaign
            </button>
          </div>
          <div className="tabs" style={{ marginTop: 20 }}>
            {[
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'campaigns', label: `Campaigns (${campaigns.length})` },
              { id: 'create', label: 'Create Ad' },
              { id: 'targeting', label: 'Targeting' },
              { id: 'guidelines', label: 'Ad Guidelines' },
            ].map(t => (
              <button key={t.id} className={`tab-item ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id as typeof activeTab)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.inner}>
          {/* Dashboard */}
          {activeTab === 'dashboard' && (
            <div>
              {/* Stats */}
              <div className={styles.statsGrid}>
                {[
                  { icon: <BarChart2 size={20} style={{ color: 'var(--color-primary)' }} />, label: 'Total spent', value: `₹${totalSpent.toLocaleString('en-IN')}`, sub: 'This month' },
                  { icon: <Eye size={20} style={{ color: 'var(--color-saffron)' }} />, label: 'Impressions', value: totalImpressions.toLocaleString('en-IN'), sub: '+18% vs last month' },
                  { icon: <MousePointer size={20} style={{ color: 'var(--color-teal)' }} />, label: 'Total clicks', value: totalClicks.toLocaleString('en-IN'), sub: `${avgCTR}% CTR` },
                  { icon: <TrendingUp size={20} style={{ color: 'var(--color-teal)' }} />, label: 'Conversions', value: totalConversions, sub: `₹${Math.round(totalSpent/totalConversions)} CPA` },
                ].map(stat => (
                  <div key={stat.label} className={`${styles.statCard} card`}>
                    {stat.icon}
                    <div className={styles.statLabel}>{stat.label}</div>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statSub} style={{ color: 'var(--color-teal)' }}>{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Chart placeholder */}
              <div className={`${styles.chartCard} card`}>
                <div className={styles.chartHeader}>
                  <h3>Campaign performance</h3>
                  <select className="form-input" style={{ width: 'auto', padding: '6px 12px', fontSize: '13px' }}>
                    <option>Last 30 days</option>
                    <option>Last 7 days</option>
                    <option>This month</option>
                  </select>
                </div>
                <div className={styles.chartArea}>
                  {/* Simple bar chart visualization */}
                  {[65, 72, 58, 80, 75, 88, 92, 85, 90, 78, 95, 88, 92, 86, 94].map((v, i) => (
                    <div key={i} className={styles.chartBar} style={{ height: `${v}%` }} title={`Day ${i+1}: ${v} clicks`} />
                  ))}
                </div>
                <div className={styles.chartLabels}>
                  {['Nov 15', 'Nov 20', 'Nov 25', 'Nov 30'].map(d => (
                    <span key={d} style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{d}</span>
                  ))}
                </div>
              </div>

              {/* Top campaigns */}
              <div className={`${styles.topCampaigns} card`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontWeight: 700 }}>Active campaigns</h3>
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('campaigns')}>View all →</button>
                </div>
                {campaigns.filter(c => c.status === 'active').map(c => (
                  <div key={c.id} className={styles.campaignRow}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: 4 }}>{c.name}</div>
                      <div style={{ display: 'flex', gap: 16, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                        <span>₹{c.spent.toLocaleString()} / ₹{c.budget.toLocaleString()}</span>
                        <span>{c.impressions.toLocaleString()} impressions</span>
                        <span>{c.ctr}% CTR</span>
                        <span>{c.conversions} conversions</span>
                      </div>
                      <div className="progress-bar" style={{ marginTop: 8, height: 4 }}>
                        <div className="progress-fill progress-primary" style={{ width: `${(c.spent/c.budget)*100}%` }} />
                      </div>
                    </div>
                    <span className={`badge ${c.status === 'active' ? 'badge-teal' : 'badge-neutral'}`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Campaigns */}
          {activeTab === 'campaigns' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h2 style={{ fontWeight: 700, fontSize: '18px' }}>All Campaigns</h2>
                <button className="btn btn-primary btn-sm"><Plus size={14} /> New campaign</button>
              </div>
              <div className={styles.campaignCards}>
                {campaigns.map(c => (
                  <div key={c.id} className={`${styles.campaignCard} card`}>
                    <div className={styles.campaignCardTop}>
                      <div>
                        <h3 style={{ fontWeight: 700, marginBottom: 4 }}>{c.name}</h3>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{c.startDate} → {c.endDate}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className={`badge ${c.status === 'active' ? 'badge-teal' : c.status === 'paused' ? 'badge-saffron' : 'badge-neutral'}`}>
                          {c.status}
                        </span>
                        <button className="btn btn-ghost btn-sm"><Settings size={14} /></button>
                      </div>
                    </div>
                    <div className={styles.campaignStats}>
                      {[
                        { label: 'Budget used', value: `₹${c.spent.toLocaleString()} / ₹${c.budget.toLocaleString()}` },
                        { label: 'Impressions', value: c.impressions.toLocaleString('en-IN') },
                        { label: 'Clicks', value: c.clicks.toLocaleString('en-IN') },
                        { label: 'CTR', value: `${c.ctr}%` },
                        { label: 'Conversions', value: c.conversions },
                        { label: 'CPC', value: `₹${c.cpc}` },
                      ].map(s => (
                        <div key={s.label} className={styles.campaignStat}>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</div>
                          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text)', marginTop: 4 }}>{s.value}</div>
                        </div>
                      ))}
                    </div>
                    <div className="progress-bar" style={{ marginTop: 12, height: 4 }}>
                      <div className="progress-fill progress-primary" style={{ width: `${Math.min(100, (c.spent/c.budget)*100)}%` }} />
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: 4 }}>
                      {Math.round((c.spent/c.budget)*100)}% of budget used
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Create Ad */}
          {activeTab === 'create' && (
            <div className={styles.createAd}>
              <h2 style={{ fontWeight: 700, fontSize: '20px', marginBottom: 24 }}>Create a new campaign</h2>
              <div className={styles.adFormGrid}>
                <div className={styles.adForm}>
                  <div className="form-group">
                    <label className="form-label">Campaign name</label>
                    <input type="text" className="form-input" placeholder="e.g. React Bootcamp — Q1 2027" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ad headline</label>
                    <input type="text" className="form-input" placeholder="Max 60 characters" maxLength={60} />
                    <span className="form-hint">Keep it clear and relevant. No superlatives or false claims.</span>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ad body</label>
                    <textarea className="form-input" rows={3} placeholder="Describe what you're offering. Max 150 characters." maxLength={150} style={{ resize: 'vertical' }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Destination URL</label>
                    <input type="url" className="form-input" placeholder="https://your-site.com/course" />
                  </div>
                  <div className={styles.adBudget}>
                    <div className="form-group">
                      <label className="form-label">Daily budget (₹)</label>
                      <input type="number" className="form-input" placeholder="500" min={100} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Duration</label>
                      <select className="form-input">
                        <option>7 days</option>
                        <option>14 days</option>
                        <option>30 days</option>
                        <option>Custom</option>
                      </select>
                    </div>
                  </div>
                  <button className="btn btn-primary btn-full btn-lg">
                    Submit for review <ArrowRight size={18} />
                  </button>
                  <p className="form-hint" style={{ textAlign: 'center' }}>
                    All ads are reviewed within 24 hours for guideline compliance before going live.
                  </p>
                </div>

                <div className={styles.adPreview}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Ad preview</div>
                  <div className="card" style={{ padding: 16 }}>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 8 }}>Sponsored · Your Business Name</div>
                    <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: 6, color: 'var(--color-text)' }}>Your ad headline will appear here</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>Your ad description — max 150 characters showing what you're offering to Hunar's users.</div>
                    <div className="btn btn-primary btn-sm btn-full">Learn more →</div>
                  </div>
                  <div className={styles.adNotes}>
                    <div className={styles.adNote}><Zap size={13} style={{ color: 'var(--color-teal)' }} /> All ads are clearly labelled "Sponsored"</div>
                    <div className={styles.adNote}><Target size={13} style={{ color: 'var(--color-teal)' }} /> Targeted to relevant skill profiles only</div>
                    <div className={styles.adNote}><Users size={13} style={{ color: 'var(--color-teal)' }} /> Never retargeting or third-party tracking</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Targeting */}
          {activeTab === 'targeting' && (
            <div>
              <h2 style={{ fontWeight: 700, fontSize: '20px', marginBottom: 8 }}>Audience targeting</h2>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                All targeting uses only Hunar's own first-party data. No third-party tracking. No retargeting across the web.
              </p>
              <div className={styles.targetingGrid}>
                {targetingOptions.map(t => (
                  <div key={t.label} className={`${styles.targetingCard} card`}>
                    <Target size={20} style={{ color: 'var(--color-primary)', marginBottom: 10 }} />
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>{t.label}</div>
                    <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: 8 }}>{t.desc}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>e.g. {t.example}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Guidelines */}
          {activeTab === 'guidelines' && (
            <div style={{ maxWidth: 700 }}>
              <h2 style={{ fontWeight: 700, fontSize: '20px', marginBottom: 8 }}>Advertising guidelines</h2>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                Hunar's ad guidelines exist to protect users from misleading content. All ads are manually reviewed.
              </p>
              {[
                { title: 'Always allowed', items: ['Course promotions', 'Job listings', 'Tool and software products', 'Events and webinars', 'Professional services'], color: 'var(--color-teal)', icon: '✓' },
                { title: 'Conditionally allowed', items: ['Financial products (must comply with SEBI/RBI rules)', 'Health and wellness', 'Educational loans', 'Hiring campaigns'], color: 'var(--color-saffron)', icon: '◑' },
                { title: 'Never allowed', items: ['Gambling or betting', 'Alcohol or tobacco', 'Political advertising', 'Pyramid schemes or MLM', 'Fake credentials or certifications', 'Content violating Indian law'], color: 'var(--color-red)', icon: '✕' },
              ].map(section => (
                <div key={section.title} className={`${styles.guidelineSection} card`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span style={{ color: section.color, fontWeight: 800, fontSize: '20px' }}>{section.icon}</span>
                    <h3 style={{ fontWeight: 700 }}>{section.title}</h3>
                  </div>
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {section.items.map(item => (
                      <li key={item} style={{ fontSize: '14px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ color: section.color, fontWeight: 700 }}>{section.icon}</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
