import type { Metadata } from 'next';
import { Providers } from '@/lib/session';
import './globals.css';

export const metadata: Metadata = {
  title: 'ITKHRportal AI',
  description: 'Your private ITKHRportal HR workspace.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}