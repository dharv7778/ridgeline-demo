import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { getPublicUser, getTeamForUser } from '@/lib/db/queries';
import { SWRConfig } from 'swr';
import { FullstoryInit, FullstoryIdentify } from './fullstory-init';
import { APP_NAME } from '@/components/brand';

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'Find, plan and share hiking trails with your crew.'
};

export const viewport: Viewport = {
  maximumScale: 1
};

const manrope = Manrope({ subsets: ['latin'] });

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`bg-white dark:bg-gray-950 text-black dark:text-white ${manrope.className}`}
    >
      <body className="min-h-[100dvh] bg-cream-50">
        <SWRConfig
          value={{
            fallback: {
              // We do NOT await here
              // Only components that read this data will suspend
              '/api/user': getPublicUser(),
              '/api/team': getTeamForUser()
            }
          }}
        >
          <FullstoryInit />
          <FullstoryIdentify />
          {children}
        </SWRConfig>
      </body>
    </html>
  );
}
