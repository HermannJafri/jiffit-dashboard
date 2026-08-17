import type { Metadata } from 'next';
import { brand } from '../constants/theme';
import { AppProviders } from '../components/app-providers';

export const metadata: Metadata = {
  title: 'Jiffit Operations',
  description: 'Jiffit operations dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: brand.fontFamily,
          background: brand.background,
          color: brand.text,
        }}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
