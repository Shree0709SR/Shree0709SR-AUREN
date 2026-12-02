'use client';

import React from 'react';
import Link from 'next/link';
import { ROUTES } from '@/lib/utils';
import styles from './Footer.module.css';

const footerLinks = {
  Product: [
    { label: 'Home', href: ROUTES.home },
    { label: 'Skills', href: ROUTES.skills },
    { label: 'Learn', href: ROUTES.learn },
    { label: 'Work', href: ROUTES.work },
    { label: 'Business', href: ROUTES.business },
    { label: 'Demo Hub', href: ROUTES.demo },
  ],
  Company: [
    { label: 'About Growly', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Careers', href: '/careers' },
    { label: 'Press', href: '/press' },
    { label: 'Contact', href: '/contact' },
  ],
  Legal: [
    { label: 'Terms of Use', href: '/terms' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Community Guidelines', href: '/guidelines' },
    { label: 'Advertising Policy', href: '/ad-policy' },
    { label: 'Refund Policy', href: '/refunds' },
  ],
  Support: [
    { label: 'Help Center', href: '/help' },
    { label: 'Community Forum', href: '/community' },
    { label: 'Report a Bug', href: '/bug-report' },
    { label: 'Accessibility', href: '/accessibility' },
  ],
};

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {/* Brand */}
        <div className={styles.brand}>
          <div className={styles.logo}>
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
              <path d="M8 18C8 14.69 10.69 12 14 12" stroke="#3B3F9E" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M20 10C20 13.31 17.31 16 14 16" stroke="#F28C28" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="8" cy="18" r="2.5" fill="#3B3F9E"/>
              <circle cx="20" cy="10" r="2.5" fill="#F28C28"/>
            </svg>
            <span className={styles.logoText}>Growly</span>
          </div>
          <p className={styles.tagline}>Learn. Collaborate.<br/>Grow together.</p>
          <div className={styles.social}>
            {['Twitter', 'LinkedIn', 'Instagram', 'YouTube'].map(s => (
              <a key={s} href="#" className={styles.socialLink} aria-label={s}>
                {s[0]}
              </a>
            ))}
          </div>
          <div className={styles.langPicker}>
            <select defaultValue="en" className={styles.langSelect}>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="ta">தமிழ்</option>
              <option value="te">తెలుగు</option>
              <option value="mr">मराठी</option>
            </select>
          </div>
        </div>

        {/* Links */}
        <div className={styles.links}>
          {Object.entries(footerLinks).map(([category, items]) => (
            <div key={category} className={styles.linkGroup}>
              <h4 className={styles.groupTitle}>{category}</h4>
              <ul className={styles.linkList}>
                {items.map(item => (
                  <li key={item.label}>
                    <Link href={item.href} className={styles.link}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className={styles.bottom}>
        <div className={styles.bottomInner}>
          <span>© 2026 Growly Technologies Pvt. Ltd. · Made with ❤️ in India</span>
          <span className={styles.disclaimer}>
            DPDP Act 2023 Compliant · Your data, your rights
          </span>
        </div>
      </div>
    </footer>
  );
}
