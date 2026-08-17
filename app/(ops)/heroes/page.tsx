'use client';

import { useState } from 'react';
import { Button, Input, Select, Space, Table, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, apiData } from '../../../lib/api';

type Hero = {
  id: number;
  name: string | null;
  phone: string;
  status: string;
  dutyStatus: string;
  rating: string | number;
  isBlacklisted: boolean;
  city: { name: string } | null;
  hub: { name: string } | null;
};

type HeroList = { total: number; heroes: Hero[] };

export default function HeroesPage() {
  const router = useRouter();
  const [status, setStatus] = useState<string | undefined>('PENDING_APPROVAL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['heroes', status, q, page],
    queryFn: () => apiData<HeroList>(api.get('/heroes', { params: { status, q: q || undefined, page, limit: 20 } })),
  });

  return (
    <div>
      <Typography.Title level={3}>Heroes</Typography.Title>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search allowClear placeholder="Name or phone" onSearch={(value) => { setQ(value); setPage(1); }} />
        <Select
          allowClear
          value={status}
          style={{ width: 220 }}
          onChange={(value) => { setStatus(value); setPage(1); }}
          options={['INCOMPLETE', 'PENDING_APPROVAL', 'VERIFIED', 'SUSPENDED', 'REJECTED'].map((value) => ({ value, label: value.replaceAll('_', ' ') }))}
        />
        <Button onClick={() => { setStatus(undefined); setPage(1); }}>All</Button>
      </Space>
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.heroes ?? []}
        pagination={{ current: page, total: query.data?.total ?? 0, pageSize: 20, onChange: setPage }}
        locale={{ emptyText: 'No heroes in this queue.' }}
        onRow={(row) => ({ onClick: () => router.push(`/heroes/${row.id}`), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Name', dataIndex: 'name', render: (value: string | null) => value || 'Unnamed' },
          { title: 'Phone', dataIndex: 'phone' },
          { title: 'Status', dataIndex: 'status', render: (value: string) => <Tag color={value === 'VERIFIED' ? 'green' : 'gold'}>{value}</Tag> },
          { title: 'Duty', dataIndex: 'dutyStatus' },
          { title: 'City', render: (_, row) => row.city?.name ?? '—' },
          { title: 'Hub', render: (_, row) => row.hub?.name ?? '—' },
          { title: 'Blacklist', dataIndex: 'isBlacklisted', render: (value: boolean) => (value ? <Tag color="red">Yes</Tag> : 'No') },
        ]}
      />
    </div>
  );
}
