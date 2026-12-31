import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  Inter,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/lib/theme/theme-context';
import { AuthProvider } from '@/lib/auth/auth-context';
import { ToastProvider } from '@/components/feedback/ToastContext';
import { ScrollRestoration } from '@/components/layout/ScrollRestoration';

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Abrar Astafaraiz | Personal Website',
  description:
    'Personal website of Abrar Astafaraiz, showcasing software development projects, technical skills, experience, and professional achievements.',
  keywords: [
    'Abrar Astafaraiz',
    'Full-Stack Developer',
    'Software Engineer',
    'Web Developer',
    'Teknik Informatika',
    'Next.js',
    'Portfolio',
  ],
  authors: [{ name: 'Abrar Astafaraiz' }],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  icons: {
    icon: [{ url: '/favicon.svg', sizes: 'any' }],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: 'Abrar Astafaraiz | Personal Website',
    description:
      'Personal website of Abrar Astafaraiz, showcasing software development projects, technical skills, experience, and professional achievements.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Abrar Astafaraiz Portfolio',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let faviconUrl = '/favicon.svg';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path');
    const filePath = path.join(process.cwd(), 'data', 'published-content.json');
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (parsed?.published?.settings?.appearance?.favicon_url) {
        faviconUrl = parsed.published.settings.appearance.favicon_url;
      }
    }
  } catch {}

  const iconUrlWithVersion = `${faviconUrl}${faviconUrl.includes('?') ? '&' : '?'}v=6`;

  return (
    <html
      lang="en"
      data-public-theme="dark"
      data-admin-theme="light"
      data-scroll-behavior="smooth"
      className={`${bricolageGrotesque.variable} ${inter.variable} ${jetbrainsMono.variable} ${plusJakartaSans.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href={iconUrlWithVersion} sizes="any" key="site-favicon" />
        <link rel="apple-touch-icon" href={iconUrlWithVersion} key="site-apple-icon" />
        <link rel="shortcut icon" href={iconUrlWithVersion} key="site-shortcut-icon" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var p = window.location.pathname;
                  var isAdm = p.indexOf('/admin') === 0 || p.indexOf('/adalah') === 0 || p.indexOf('/finance') === 0;
                  var pub = localStorage.getItem('abrar_public_theme_pref');
                  var adm = localStorage.getItem('abrar_admin_theme_pref');

                  var resolvedPub = (pub === 'light' || pub === 'dark') ? pub : 'dark';
                  var resolvedAdm = (adm === 'dark' || adm === 'light') ? adm : 'light';

                  document.documentElement.setAttribute('data-public-theme', resolvedPub);
                  document.documentElement.setAttribute('data-admin-theme', resolvedAdm);

                  var shouldDark = isAdm ? (resolvedAdm === 'dark') : (resolvedPub === 'dark');
                  if (shouldDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col selection:bg-[#C8FF3D] selection:text-[#0B0B0F]">
        <ScrollRestoration />
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
