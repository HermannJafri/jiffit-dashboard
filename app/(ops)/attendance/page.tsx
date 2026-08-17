'use client';

import { Table, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api, apiData } from '../../../lib/api';

type Row = {
  id: number;
  checkedInAt: string;
  checkedOutAt: string | null;
  distanceMeters: number;
  hero: { name: string | null; phone: string };
  hub: { name: string };
};

export default function AttendancePage() {
  const query = useQuery({
    queryKey: ['hero-attendance'],
    queryFn: () => apiData<{ total: number; attendance: Row[] }>(api.get('/heroes/attendance', { params: { limit: 50 } })),
  });

  return (
    <div>
      <Typography.Title level={3}>Hero attendance</Typography.Title>
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.attendance ?? []}
        pagination={{ pageSize: 50, total: query.data?.total ?? 0 }}
        locale={{ emptyText: 'No check-ins yet.' }}
        columns={[
          { title: 'Hero', render: (_, row) => row.hero.name || row.hero.phone },
          { title: 'Hub', render: (_, row) => row.hub.name },
          { title: 'In', dataIndex: 'checkedInAt' },
          { title: 'Out', dataIndex: 'checkedOutAt', render: (value: string | null) => value || <Tag color="green">On duty</Tag> },
          { title: 'Distance (m)', dataIndex: 'distanceMeters' },
        ]}
      />
    </div>
  );
}
