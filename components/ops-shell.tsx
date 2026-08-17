'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, Button, Drawer, Layout, Menu, Typography } from 'antd';
import {
  CalendarOutlined,
  EnvironmentOutlined,
  LogoutOutlined,
  MenuOutlined,
  SettingOutlined,
  ShopOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { brand } from '../constants/theme';
import { useAuthStore } from '../stores/auth-store';

const { Header, Sider, Content } = Layout;

const NAV = [
  { key: '/', icon: <UnorderedListOutlined />, label: 'Overview' },
  { key: '/bookings', icon: <CalendarOutlined />, label: 'Bookings' },
  { key: '/heroes', icon: <TeamOutlined />, label: 'Heroes' },
  { key: '/attendance', icon: <CalendarOutlined />, label: 'Attendance' },
  { key: '/leaves', icon: <CalendarOutlined />, label: 'Leaves' },
  { key: '/customers', icon: <UserOutlined />, label: 'Customers' },
  { key: '/catalog', icon: <ShopOutlined />, label: 'Catalog' },
  { key: '/geography', icon: <EnvironmentOutlined />, label: 'Geography' },
  { key: '/capacity', icon: <CalendarOutlined />, label: 'Capacity' },
  { key: '/cash-collection', icon: <WalletOutlined />, label: 'Cash collection' },
  { key: '/settings', icon: <SettingOutlined />, label: 'Settings' },
];

export function OpsShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrated, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    void Promise.resolve(useAuthStore.persist.rehydrate()).finally(() => {
      useAuthStore.getState().setHydrated();
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace('/login');
  }, [hydrated, user, router]);

  const selected = useMemo(() => {
    const match = NAV.slice()
      .sort((a, b) => b.key.length - a.key.length)
      .find((item) => item.key !== '/' && pathname.startsWith(item.key));
    return match?.key ?? '/';
  }, [pathname]);

  const menu = (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[selected]}
      items={NAV.map((item) => ({ ...item, onClick: () => { router.push(item.key); setMobileOpen(false); } }))}
      style={{ background: 'transparent', border: 0 }}
    />
  );

  if (!hydrated || !user) {
    return <div style={{ minHeight: '100vh', background: brand.background }} />;
  }

  const sider = (
    <div>
      <div style={{ padding: 20, color: '#fff', fontWeight: 800, letterSpacing: 1.4 }}>JIFFIT</div>
      {menu}
    </div>
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={240}
        style={{ background: '#1e1b4b' }}
        trigger={null}
      >
        {sider}
      </Sider>
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        placement="left"
        styles={{ body: { padding: 0, background: '#1e1b4b' } }}
        width={240}
      >
        {sider}
      </Drawer>
      <Layout>
        <Header
          style={{
            background: brand.surface,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <Button type="text" icon={<MenuOutlined />} onClick={() => setMobileOpen(true)} className="ops-mobile-menu" />
          <Typography.Text strong>Operations</Typography.Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar style={{ background: brand.primary }}>{user.name.slice(0, 1).toUpperCase()}</Avatar>
            <div>
              <div style={{ fontWeight: 600 }}>{user.name}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {user.role}
              </Typography.Text>
            </div>
            <Button
              icon={<LogoutOutlined />}
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
            >
              Sign out
            </Button>
          </div>
        </Header>
        <Content style={{ padding: 24 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
