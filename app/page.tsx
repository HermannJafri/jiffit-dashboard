import Link from 'next/link';
import { brand } from '../constants/theme';

export default function HomePage() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <section
        style={{
          background: brand.surface,
          borderRadius: 16,
          padding: 40,
          maxWidth: 520,
          boxShadow: '0 12px 40px rgba(15, 23, 42, 0.08)',
        }}
      >
        <p style={{ letterSpacing: 2, color: brand.primary, fontWeight: 700, margin: 0 }}>JIFFIT OPERATIONS</p>
        <h1 style={{ marginTop: 12 }}>Ops console scaffold is in place.</h1>
        <p style={{ color: brand.muted, lineHeight: 1.6 }}>
          Bookings, heroes, cash collection, and capacity screens will land against{' '}
          <code>/api/v1</code>. Sign in uses the new backend JWT.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-block',
            marginTop: 16,
            background: brand.primary,
            color: '#fff',
            textDecoration: 'none',
            padding: '12px 20px',
            borderRadius: 10,
            fontWeight: 600,
          }}
        >
          Go to login
        </Link>
      </section>
    </main>
  );
}
