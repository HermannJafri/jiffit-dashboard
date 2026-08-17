'use client';

import { Card, Col, Row, Statistic, Table, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api, apiData } from '../../lib/api';

type BookingList = {
  total: number;
  bookings: Array<{
    id: number;
    bookingNo: string;
    status: string;
    paymentStatus: string;
    customerName: string;
    payableTotal: string;
    scheduledDate: string | null;
    city: { name: string } | null;
  }>;
};

type HeroList = { total: number; heroes: Array<{ id: number; status: string }> };

export default function OverviewPage() {
  const bookings = useQuery({
    queryKey: ['overview-bookings'],
    queryFn: () => apiData<BookingList>(api.get('/bookings', { params: { limit: 8 } })),
  });
  const pendingHeroes = useQuery({
    queryKey: ['overview-heroes-pending'],
    queryFn: () => apiData<HeroList>(api.get('/heroes', { params: { status: 'PENDING_APPROVAL', limit: 5 } })),
  });
  const cash = useQuery({
    queryKey: ['overview-cash'],
    queryFn: () =>
      apiData<BookingList>(api.get('/bookings', { params: { paymentMethod: 'CASH', cashSettled: 'false', limit: 1 } })),
  });

  return (
    <div>
      <Typography.Title level={3}>Overview</Typography.Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card loading={bookings.isLoading}>
            <Statistic title="Bookings" value={bookings.data?.total ?? 0} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card loading={pendingHeroes.isLoading}>
            <Statistic title="Heroes awaiting verification" value={pendingHeroes.data?.total ?? 0} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card loading={cash.isLoading}>
            <Statistic title="Unsettled cash jobs" value={cash.data?.total ?? 0} />
          </Card>
        </Col>
      </Row>
      <Card title="Latest bookings" style={{ marginTop: 24 }} extra={<Link href="/bookings">View all</Link>}>
        <Table
          rowKey="id"
          loading={bookings.isLoading}
          pagination={false}
          dataSource={bookings.data?.bookings ?? []}
          locale={{ emptyText: 'No bookings yet. Create one from Bookings.' }}
          columns={[
            { title: 'No', dataIndex: 'bookingNo', render: (value: string, row) => <Link href={`/bookings/${row.id}`}>{value}</Link> },
            { title: 'Customer', dataIndex: 'customerName' },
            { title: 'City', render: (_, row) => row.city?.name ?? '—' },
            { title: 'Status', dataIndex: 'status', render: (value: string) => <Tag>{value}</Tag> },
            { title: 'Payment', dataIndex: 'paymentStatus' },
            { title: 'Total', dataIndex: 'payableTotal', render: (value: string) => `₹${value}` },
          ]}
        />
      </Card>
    </div>
  );
}
