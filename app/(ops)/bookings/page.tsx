'use client';

import { useState } from 'react';
import { Button, DatePicker, Input, Select, Space, Table, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import { api, apiData } from '../../../lib/api';

type BookingRow = {
  id: number;
  bookingNo: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  customerName: string;
  customerPhone: string;
  payableTotal: string;
  scheduledDate: string | null;
  scheduledFromTime: string | null;
  city: { name: string } | null;
  assignedHero: { name: string | null } | null;
};

type BookingList = { total: number; page: number; limit: number; bookings: BookingRow[] };

const STATUSES = [
  'PENDING_PAYMENT',
  'PENDING_ASSIGNMENT',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'ON_HOLD',
];

export default function BookingsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>();
  const [q, setQ] = useState('');
  const [date, setDate] = useState<string | undefined>();

  const query = useQuery({
    queryKey: ['bookings', page, status, q, date],
    queryFn: () =>
      apiData<BookingList>(
        api.get('/bookings', {
          params: { page, limit: 20, status, q: q || undefined, dateFrom: date, dateTo: date },
        }),
      ),
  });

  return (
    <div>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Bookings
        </Typography.Title>
        <Button type="primary" onClick={() => router.push('/bookings/new')}>
          New booking
        </Button>
      </Space>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search allowClear placeholder="Search number, name, phone" onSearch={(value) => { setQ(value); setPage(1); }} style={{ width: 280 }} />
        <Select
          allowClear
          placeholder="Status"
          style={{ width: 220 }}
          options={STATUSES.map((value) => ({ value, label: value.replaceAll('_', ' ') }))}
          onChange={(value) => { setStatus(value); setPage(1); }}
        />
        <DatePicker onChange={(value) => { setDate(value ? value.format('YYYY-MM-DD') : undefined); setPage(1); }} />
      </Space>
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.bookings ?? []}
        pagination={{ current: page, pageSize: 20, total: query.data?.total ?? 0, onChange: setPage }}
        locale={{ emptyText: 'No bookings match these filters.' }}
        onRow={(row) => ({ onClick: () => router.push(`/bookings/${row.id}`), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'No', dataIndex: 'bookingNo', render: (value: string, row) => <Link href={`/bookings/${row.id}`}>{value}</Link> },
          { title: 'When', render: (_, row) => `${row.scheduledDate ? dayjs(row.scheduledDate).format('DD MMM') : '—'} ${row.scheduledFromTime ?? ''}` },
          { title: 'Customer', render: (_, row) => `${row.customerName} · ${row.customerPhone}` },
          { title: 'City', render: (_, row) => row.city?.name ?? '—' },
          { title: 'Hero', render: (_, row) => row.assignedHero?.name ?? 'Unassigned' },
          { title: 'Status', dataIndex: 'status', render: (value: string) => <Tag color={value === 'CANCELLED' ? 'red' : 'geekblue'}>{value}</Tag> },
          { title: 'Pay', render: (_, row) => `${row.paymentMethod ?? '—'} / ${row.paymentStatus}` },
          { title: 'Total', dataIndex: 'payableTotal', render: (value: string) => `₹${value}` },
        ]}
      />
    </div>
  );
}
