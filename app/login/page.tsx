'use client';

import { FormEvent, useState } from 'react';
import { brand } from '../../constants/theme';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    const response = await fetch('/api/v1/auth/dashboard/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = (await response.json()) as { success: boolean; message: string };
    setMessage(payload.message);
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: brand.background }}>
      <form
        onSubmit={onSubmit}
        style={{
          width: 360,
          background: brand.surface,
          padding: 32,
          borderRadius: 16,
          boxShadow: '0 12px 40px rgba(15, 23, 42, 0.08)',
        }}
      >
        <h1 style={{ marginTop: 0, color: brand.primaryStrong }}>Jiffit</h1>
        <p style={{ color: brand.muted }}>Operations login</p>
        <label style={{ display: 'block', marginBottom: 12 }}>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ width: '100%', marginTop: 6, padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}
          />
        </label>
        <label style={{ display: 'block', marginBottom: 16 }}>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', marginTop: 6, padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}
          />
        </label>
        <button
          type="submit"
          style={{
            width: '100%',
            background: brand.primary,
            color: '#fff',
            border: 0,
            borderRadius: 10,
            padding: 12,
            fontWeight: 600,
          }}
        >
          Sign in
        </button>
        {message ? <p style={{ marginBottom: 0 }}>{message}</p> : null}
      </form>
    </main>
  );
}
