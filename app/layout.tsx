import type { Metadata } from 'next';
import { brand } from '../constants/theme';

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
        {children}
      </body>
    </html>
  );
}
