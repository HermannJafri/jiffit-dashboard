'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Form, Input, Typography } from 'antd';
import { brand } from '../../constants/theme';
import { useAuthStore } from '../../stores/auth-store';
import { apiErrorMessage } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { user, hydrated, login } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void Promise.resolve(useAuthStore.persist.rehydrate()).finally(() => {
      useAuthStore.getState().setHydrated();
    });
  }, []);

  useEffect(() => {
    if (hydrated && user) router.replace('/');
  }, [hydrated, user, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await login(username, password);
      router.replace('/');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Invalid credentials'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: brand.background }}>
      <form
        onSubmit={onSubmit}
        style={{
          width: 380,
          background: brand.surface,
          padding: 32,
          borderRadius: 16,
          boxShadow: '0 12px 40px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Typography.Title level={3} style={{ color: brand.primaryStrong, marginTop: 0 }}>
          Jiffit
        </Typography.Title>
        <Typography.Paragraph type="secondary">Operations login</Typography.Paragraph>
        <Form layout="vertical">
          <Form.Item label="Username">
            <Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </Form.Item>
          <Form.Item label="Password">
            <Input.Password value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            Sign in
          </Button>
        </Form>
        {message ? <Alert style={{ marginTop: 16 }} type="error" message={message} showIcon /> : null}
      </form>
    </main>
  );
}
