'use client';

import React, { useState } from 'react';
import {
  User, Bell, Shield, CreditCard, Globe, Moon, Sun,
  Lock, Trash2, Download, ChevronRight, Check, Zap, Gauge
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import AuthGuard from '@/components/ui/AuthGuard';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useDataSaver } from '@/contexts/DataSaverContext';
import { extractErrorMessage } from '@/lib/apiClient';
import styles from './page.module.css';

const sections = [
  { id: 'profile', icon: <User size={16} />, label: 'Profile' },
  { id: 'notifications', icon: <Bell size={16} />, label: 'Notifications' },
  { id: 'privacy', icon: <Shield size={16} />, label: 'Privacy & Safety' },
  { id: 'appearance', icon: <Moon size={16} />, label: 'Appearance' },
  { id: 'payments', icon: <CreditCard size={16} />, label: 'Payments & Credits' },
  { id: 'language', icon: <Globe size={16} />, label: 'Language & Region' },
  { id: 'account', icon: <Lock size={16} />, label: 'Account' },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`${styles.toggle} ${checked ? styles.toggleOn : ''}`}
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
    >
      <span className={styles.toggleThumb} />
    </button>
  );
}

export default function SettingsPage() {
  const { user, logout, updateUser, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { dataSaver, toggleDataSaver } = useDataSaver();
  const [activeSection, setActiveSection] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? '',
    headline: user?.headline ?? '',
    city: user?.city ?? '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  React.useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name ?? '',
        headline: user.headline ?? '',
        city: user.city ?? '',
      });
    }
  }, [user]);

  const handleAvatarFileChange = async (file: File | null) => {
    if (!file) return;
    setProfileErr('');
    setProfileMsg('');
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await fetch('/api/me/avatar', { method: 'POST', body: fd, credentials: 'same-origin' });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setProfileErr(extractErrorMessage(json, 'Could not upload photo.'));
        return;
      }
      await refreshUser();
      setProfileMsg('Profile picture updated!');
    } catch (err) {
      setProfileErr(extractErrorMessage(err));
    }
  };

  const handleRemovePhoto = async () => {
    setProfileErr('');
    setProfileMsg('');
    try {
      const res = await fetch('/api/me/avatar', { method: 'DELETE', credentials: 'same-origin' });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setProfileErr(extractErrorMessage(json, 'Could not remove photo.'));
        return;
      }
      await refreshUser();
      setProfileMsg('Profile picture removed.');
    } catch (err) {
      setProfileErr(extractErrorMessage(err));
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileErr('');
    setProfileMsg('');
    try {
      await updateUser({
        name: profileForm.name.trim(),
        headline: profileForm.headline.trim(),
        city: profileForm.city.trim(),
      });
      setProfileMsg('Profile saved!');
    } catch (err) {
      setProfileErr(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  // Notification prefs
  const [notifs, setNotifs] = useState({
    swapRequests: true, sessionReminders: true, messages: true,
    newFollowers: true, courseUpdates: false, weeklyDigest: true,
    marketing: false, pushEnabled: true, emailEnabled: true, smsEnabled: false,
  });

  // Privacy prefs
  const [privacy, setPrivacy] = useState({
    profilePublic: true, showCity: true, showSkills: true,
    allowSwapRequests: true, showOnline: true, showActivity: false,
    twoFactorEnabled: false, loginAlerts: true,
  });

  const setNotif = (key: keyof typeof notifs) => (val: boolean) =>
    setNotifs(n => ({ ...n, [key]: val }));
  const setPriv = (key: keyof typeof privacy) => (val: boolean) =>
    setPrivacy(p => ({ ...p, [key]: val }));

  return (
    <AuthGuard title="Sign in to access Settings" description="Manage your profile, notifications, privacy, and theme preferences after signing in.">
      <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          {/* Sidebar */}
          <div className={styles.sidebar}>
            <h1 className={styles.pageTitle}>Settings</h1>
            <nav className={styles.nav}>
              {sections.map(s => (
                <button
                  key={s.id}
                  className={`${styles.navItem} ${activeSection === s.id ? styles.navItemActive : ''}`}
                  onClick={() => setActiveSection(s.id)}
                >
                  <span className={styles.navIcon}>{s.icon}</span>
                  {s.label}
                  <ChevronRight size={14} className={styles.navArrow} />
                </button>
              ))}
              <button className={`${styles.navItem} ${styles.navItemDanger}`} onClick={logout}>
                <span className={styles.navIcon}><Trash2 size={16} /></span>
                Sign out
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className={styles.content}>
            {/* Profile settings */}
            {activeSection === 'profile' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Profile</h2>
                <div className={styles.card}>
                  <div className={styles.avatarRow}>
                    <UserAvatar userId={user?.id} name={user?.name} avatar={user?.avatar} size={68} linkToProfile={false} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '16px' }}>{user?.name ?? 'Your Name'}</div>
                      <div style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>{user?.email}</div>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                        Change photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => void handleAvatarFileChange(e.target.files?.[0] || null)}
                        />
                      </label>
                      {user?.avatar && (
                        <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => void handleRemovePhoto()}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  {profileErr && <div className="form-error" style={{ marginTop: 10 }}>{profileErr}</div>}
                  {profileMsg && <div style={{ marginTop: 10, fontSize: 13, color: '#0d9488', fontWeight: 600 }}>{profileMsg}</div>}
                </div>
                <div className={styles.card}>
                  <div className="form-group" style={{ marginBottom: 16 }}>
                    <label className="form-label">Full name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 16 }}>
                    <label className="form-label">Headline</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Full-Stack Engineer & Educator"
                      value={profileForm.headline}
                      onChange={(e) => setProfileForm((f) => ({ ...f, headline: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 16 }}>
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Bengaluru"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
                    <button type="button" className="btn btn-primary" disabled={savingProfile} onClick={() => void handleSaveProfile()}>
                      {savingProfile ? 'Saving…' : 'Save changes'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications */}
            {activeSection === 'notifications' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Notifications</h2>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Channels</h3>
                  {[
                    { key: 'pushEnabled', label: 'Push notifications', desc: 'Real-time alerts in-app and on mobile' },
                    { key: 'emailEnabled', label: 'Email notifications', desc: `Sent to ${user?.email ?? 'your email'}` },
                    { key: 'smsEnabled', label: 'SMS notifications', desc: 'Only for session reminders. Standard rates apply.' },
                  ].map(item => (
                    <div key={item.key} className={styles.settingRow}>
                      <div>
                        <div className={styles.settingLabel}>{item.label}</div>
                        <div className={styles.settingDesc}>{item.desc}</div>
                      </div>
                      <Toggle checked={notifs[item.key as keyof typeof notifs]} onChange={setNotif(item.key as keyof typeof notifs)} />
                    </div>
                  ))}
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>What to notify me about</h3>
                  {[
                    { key: 'swapRequests', label: 'Swap requests', desc: 'When someone sends or accepts a swap' },
                    { key: 'sessionReminders', label: 'Session reminders', desc: '30 minutes before each session' },
                    { key: 'messages', label: 'New messages', desc: 'Direct messages and workspace chat' },
                    { key: 'newFollowers', label: 'New followers', desc: 'When someone follows your profile' },
                    { key: 'courseUpdates', label: 'Course updates', desc: 'New lessons and announcements from enrolled courses' },
                    { key: 'weeklyDigest', label: 'Weekly digest', desc: 'Summary of your activity and top matches' },
                    { key: 'marketing', label: 'Product updates & tips', desc: 'Occasional tips from the Growly team' },
                  ].map(item => (
                    <div key={item.key} className={styles.settingRow}>
                      <div>
                        <div className={styles.settingLabel}>{item.label}</div>
                        <div className={styles.settingDesc}>{item.desc}</div>
                      </div>
                      <Toggle checked={notifs[item.key as keyof typeof notifs]} onChange={setNotif(item.key as keyof typeof notifs)} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy */}
            {activeSection === 'privacy' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Privacy & Safety</h2>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Profile visibility</h3>
                  {[
                    { key: 'profilePublic', label: 'Public profile', desc: 'Anyone can view your profile. Toggle off to make it visible only to logged-in users.' },
                    { key: 'showCity', label: 'Show city', desc: 'Display your city on your profile' },
                    { key: 'showSkills', label: 'Show skills publicly', desc: 'Your teaches and wants are visible in search results' },
                    { key: 'showOnline', label: 'Show online status', desc: 'Others can see when you are online' },
                    { key: 'showActivity', label: 'Show recent activity', desc: 'Others can see what you have been learning' },
                    { key: 'allowSwapRequests', label: 'Allow swap requests', desc: 'Others can send you swap requests directly' },
                  ].map(item => (
                    <div key={item.key} className={styles.settingRow}>
                      <div>
                        <div className={styles.settingLabel}>{item.label}</div>
                        <div className={styles.settingDesc}>{item.desc}</div>
                      </div>
                      <Toggle checked={privacy[item.key as keyof typeof privacy]} onChange={setPriv(item.key as keyof typeof privacy)} />
                    </div>
                  ))}
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Security</h3>
                  {[
                    { key: 'twoFactorEnabled', label: 'Two-factor authentication', desc: 'Add extra security to your account via OTP' },
                    { key: 'loginAlerts', label: 'Login alerts', desc: 'Get notified of new logins to your account' },
                  ].map(item => (
                    <div key={item.key} className={styles.settingRow}>
                      <div>
                        <div className={styles.settingLabel}>{item.label}</div>
                        <div className={styles.settingDesc}>{item.desc}</div>
                      </div>
                      <Toggle checked={privacy[item.key as keyof typeof privacy]} onChange={setPriv(item.key as keyof typeof privacy)} />
                    </div>
                  ))}
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Change password</div>
                      <div className={styles.settingDesc}>Last changed: Never</div>
                    </div>
                    <button className="btn btn-outline btn-sm">Change</button>
                  </div>
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Data & Privacy</h3>
                  <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
                    Growly stores only the data necessary to run the platform. We comply with India&apos;s Digital Personal Data Protection Act (DPDP) 2023. We never sell your data to third parties.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button className="btn btn-outline btn-sm"><Download size={13} /> Download my data</button>
                    <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-red)', borderColor: 'var(--color-red)' }}><Trash2 size={13} /> Delete account</button>
                  </div>
                </div>
              </div>
            )}

            {/* Appearance */}
            {activeSection === 'appearance' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Appearance</h2>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Theme</h3>
                  <div className={styles.themeOptions}>
                    {[
                      { id: 'light', icon: <Sun size={20} />, label: 'Light' },
                      { id: 'dark', icon: <Moon size={20} />, label: 'Dark' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        className={`${styles.themeOption} ${theme === opt.id ? styles.themeOptionActive : ''}`}
                        onClick={toggleTheme}
                      >
                        <div className={styles.themeOptionIcon}>{opt.icon}</div>
                        <div className={styles.themeOptionLabel}>{opt.label}</div>
                        {theme === opt.id && <Check size={16} className={styles.themeCheck} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Font size</h3>
                  <div className={styles.fontOptions}>
                    {['Small', 'Default', 'Large'].map(f => (
                      <button key={f} className={`${styles.fontOption} ${f === 'Default' ? styles.fontOptionActive : ''}`}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Data & performance</h3>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Data saver</div>
                      <div className={styles.settingDesc}>
                        Reduce animations, shadows and media weight on slow or metered connections.
                      </div>
                    </div>
                    <Toggle checked={dataSaver} onChange={toggleDataSaver} />
                  </div>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Offline access</div>
                      <div className={styles.settingDesc}>
                        Recently visited pages and the app shell are cached on this device for offline use.
                      </div>
                    </div>
                    <span className="badge badge-teal"><Gauge size={12} /> Enabled</span>
                  </div>
                </div>
              </div>
            )}

            {/* Payments */}
            {activeSection === 'payments' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Payments & Credits</h2>
                <div className={styles.card}>
                  <div className={styles.creditsDisplay}>
                    <Zap size={24} style={{ color: 'var(--color-saffron)' }} />
                    <div>
                      <div className={styles.creditsNum}>{user?.swapCredits ?? 8}</div>
                      <div className={styles.creditsLabel}>Growly Credits</div>
                    </div>
                    <button className="btn btn-saffron btn-sm" style={{ marginLeft: 'auto' }}>Top up</button>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: 12 }}>
                    1 credit = 1 hour of skill swapping. You earn 1 credit for every hour you teach.
                    Free credits: 3 on signup, 2 for profile completion.
                  </p>
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Payment methods</h3>
                  <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--color-text-muted)' }}>
                    <CreditCard size={40} style={{ margin: '0 auto 12px' }} />
                    <p style={{ fontSize: '14px' }}>No payment methods saved yet.</p>
                    <button className="btn btn-outline btn-sm" style={{ marginTop: 12 }}>+ Add payment method</button>
                  </div>
                </div>
              </div>
            )}

            {/* Language */}
            {activeSection === 'language' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Language & Region</h2>
                <div className={styles.card}>
                  <div className="form-group" style={{ marginBottom: 16 }}>
                    <label className="form-label">Platform language</label>
                    <select className="form-input">
                      <option>English</option>
                      <option>हिन्दी (Hindi)</option>
                      <option>தமிழ் (Tamil)</option>
                      <option>తెలుగు (Telugu)</option>
                      <option>ಕನ್ನಡ (Kannada)</option>
                      <option>मराठी (Marathi)</option>
                      <option>বাংলা (Bengali)</option>
                      <option>ਪੰਜਾਬੀ (Punjabi)</option>
                      <option>ગુજરાતી (Gujarati)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time zone</label>
                    <select className="form-input">
                      <option>India Standard Time (IST, UTC+5:30)</option>
                      <option>UTC</option>
                      <option>Asia/Kolkata</option>
                    </select>
                  </div>
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 16, marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                    <button className="btn btn-primary">Save</button>
                  </div>
                </div>
              </div>
            )}

            {/* Account */}
            {activeSection === 'account' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Account</h2>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle}>Account details</h3>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Email address</div>
                      <div className={styles.settingDesc}>{user?.email}</div>
                    </div>
                    <button className="btn btn-outline btn-sm">Change</button>
                  </div>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Phone number</div>
                      <div className={styles.settingDesc}>Not added</div>
                    </div>
                    <button className="btn btn-outline btn-sm">Add</button>
                  </div>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Verification status</div>
                      <div className={styles.settingDesc}>{user?.isVerified ? 'Identity verified' : 'Not verified — verify to unlock more features'}</div>
                    </div>
                    {!user?.isVerified && <button className="btn btn-primary btn-sm">Verify now</button>}
                  </div>
                </div>
                <div className={styles.card}>
                  <h3 className={styles.cardSubtitle} style={{ color: 'var(--color-red)' }}>Danger zone</h3>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Deactivate account</div>
                      <div className={styles.settingDesc}>Temporarily hide your profile. You can reactivate any time.</div>
                    </div>
                    <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-red)', borderColor: 'var(--color-red)' }}>Deactivate</button>
                  </div>
                  <div className={styles.settingRow}>
                    <div>
                      <div className={styles.settingLabel}>Delete account</div>
                      <div className={styles.settingDesc}>Permanently delete your account and all data. This cannot be undone.</div>
                    </div>
                    <button className="btn btn-danger btn-sm"><Trash2 size={13} /> Delete</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
    </AuthGuard>
  );
}
