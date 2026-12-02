import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { DataSaverProvider } from '@/contexts/DataSaverContext';
import OfflineBanner from '@/components/ui/OfflineBanner';
import ServiceWorkerRegister from '@/components/ui/ServiceWorkerRegister';
import '@/styles/globals.css';
import '@/styles/animations.css';

export const metadata: Metadata = {
  title: 'Growly — Swap skills. Learn live. Build together.',
  description: 'Growly is one place to swap skills, learn from live webinars and courses, work on real projects with teams, and grow a verified professional identity — all with a single account.',
  keywords: ['skill swap', 'learning', 'webinars', 'courses', 'mentoring', 'India', 'professional network', 'Growly'],
  authors: [{ name: 'Growly Team' }],
  manifest: '/manifest.json',
  applicationName: 'Growly',
  appleWebApp: {
    capable: true,
    title: 'Growly',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Growly — Swap skills. Learn live. Build together.',
    description: 'Swap skills, learn live, work in teams — one platform for India\'s learning and builder community.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Growly — Swap skills. Learn live. Build together.',
    description: 'Swap skills, learn live, work in teams — one platform for India\'s learning and builder community.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3B3F9E',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <DataSaverProvider>
              <OfflineBanner />
              <ServiceWorkerRegister />
              {children}
            </DataSaverProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
