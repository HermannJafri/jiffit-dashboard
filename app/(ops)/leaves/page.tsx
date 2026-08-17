'use client';

import { Button, Space, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type Leave = {
  id: number;
  type: string;
  status: string;
  fromDate: string;
  toDate: string;
  reason: string;
  hero: { name: string | null; phone: string };
};

export default function LeavesPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['hero-leaves'],
    queryFn: () => apiData<{ total: number; leaves: Leave[] }>(api.get('/heroes/leaves', { params: { limit: 50 } })),
  });
  const review = useMutation({
    mutationFn: (input: { id: number; status: 'APPROVED' | 'REJECTED' }) =>
      apiData(api.patch(`/heroes/leaves/${input.id}`, { status: input.status })),
    onSuccess: async () => {
      message.success('Updated');
      await queryClient.invalidateQueries({ queryKey: ['hero-leaves'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <Typography.Title level={3}>Hero leaves</Typography.Title>
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.leaves ?? []}
        locale={{ emptyText: 'No leave requests.' }}
        columns={[
          { title: 'Hero', render: (_, row) => row.hero.name || row.hero.phone },
          { title: 'Type', dataIndex: 'type' },
          { title: 'Dates', render: (_, row) => `${row.fromDate.slice(0, 10)} → ${row.toDate.slice(0, 10)}` },
          { title: 'Status', dataIndex: 'status', render: (value: string) => <Tag>{value}</Tag> },
          { title: 'Reason', dataIndex: 'reason' },
          {
            title: '',
            render: (_, row) =>
              row.status === 'PENDING' ? (
                <Space>
                  <Button size="small" type="primary" onClick={() => review.mutate({ id: row.id, status: 'APPROVED' })}>Approve</Button>
                  <Button size="small" danger onClick={() => review.mutate({ id: row.id, status: 'REJECTED' })}>Reject</Button>
                </Space>
              ) : null,
          },
        ]}
      />
    </div>
  );
}
