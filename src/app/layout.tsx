import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { DataSaverProvider } from '@/contexts/DataSaverContext';
import OfflineBanner from '@/components/ui/OfflineBanner';
import ServiceWorkerRegister from '@/components/ui/ServiceWorkerRegister';
import '@/styles/globals.css';
import '@/styles/animations.css';

export const metadata: Metadata = {
  title: 'Hunar — Share your Hunar. Grow together.',
  description: 'Hunar is one place to swap skills, learn from live and recorded teaching, work on real projects with teams, and grow a professional identity — all with a single account.',
  keywords: ['skill swap', 'learning', 'webinars', 'courses', 'mentoring', 'India', 'professional network', 'Hunar'],
  authors: [{ name: 'Hunar Team' }],
  manifest: '/manifest.json',
  applicationName: 'Hunar',
  appleWebApp: {
    capable: true,
    title: 'Hunar',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Hunar — Share your Hunar. Grow together.',
    description: 'Swap skills, learn live, work in teams — one platform for India\'s learning community.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hunar — Share your Hunar. Grow together.',
    description: 'Swap skills, learn live, work in teams — one platform for India\'s learning community.',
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
