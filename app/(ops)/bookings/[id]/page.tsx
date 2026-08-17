'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Button, Card, Descriptions, Form, Input, Modal, Select, Space, Table, Tag, Timeline, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiData, apiErrorMessage } from '../../../../lib/api';

type Booking = {
  id: number;
  bookingNo: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  payableTotal: string;
  customerName: string;
  customerPhone: string;
  serviceAddress: string;
  scheduledDate: string | null;
  scheduledFromTime: string | null;
  scheduledToTime: string | null;
  startOtp: string | null;
  adminNotes: string | null;
  customerNotes: string | null;
  cashSettled: boolean;
  city: { name: string } | null;
  assignedHero: { id: number; name: string | null; phone: string } | null;
  items: Array<{ id: number; name: string; quantity: number; totalAmount: string }>;
  statusHistory: Array<{ id: number; fromStatus: string | null; toStatus: string; message: string | null; createdAt: string; reasonText: string | null }>;
};

type EligibleHero = {
  heroId: number;
  heroName: string | null;
  etaSeconds: number;
  distanceMeters: number;
  rating: number;
  workload: number;
};

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const [assignOpen, setAssignOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const bookingQuery = useQuery({
    queryKey: ['booking', id],
    queryFn: () => apiData<Booking>(api.get(`/bookings/${id}`)),
    enabled: Number.isInteger(id),
  });
  const eligibleQuery = useQuery({
    queryKey: ['eligible-heroes', id],
    queryFn: () => apiData<EligibleHero[]>(api.get(`/bookings/${id}/eligible-heroes`)),
    enabled: assignOpen,
  });

  const assign = useMutation({
    mutationFn: (values: { heroId: number; reason: string }) => apiData(api.patch(`/bookings/${id}/assign`, values)),
    onSuccess: async () => {
      message.success('Hero assigned');
      setAssignOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['booking', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const dispatchNow = useMutation({
    mutationFn: () => apiData(api.post(`/bookings/${id}/dispatch`)),
    onSuccess: async () => {
      message.success('Dispatch queued');
      await queryClient.invalidateQueries({ queryKey: ['booking', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const cancel = useMutation({
    mutationFn: (reason: string) => apiData(api.patch(`/bookings/${id}/cancel`, { reason })),
    onSuccess: async () => {
      message.success('Cancelled');
      setCancelOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['booking', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  const booking = bookingQuery.data;
  const canAssign = useMemo(
    () => booking && ['PENDING_ASSIGNMENT', 'ON_HOLD', 'ASSIGNED'].includes(booking.status),
    [booking],
  );

  if (bookingQuery.isError) {
    return <Alert type="error" message={apiErrorMessage(bookingQuery.error, 'Could not load booking')} />;
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => router.push('/bookings')}>Back</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {booking?.bookingNo ?? 'Booking'}
        </Typography.Title>
        {booking ? <Tag>{booking.status}</Tag> : null}
      </Space>
      <Card loading={bookingQuery.isLoading}>
        {booking ? (
          <>
            <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
              <Descriptions.Item label="Customer">{booking.customerName} · {booking.customerPhone}</Descriptions.Item>
              <Descriptions.Item label="City">{booking.city?.name ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Address" span={2}>{booking.serviceAddress}</Descriptions.Item>
              <Descriptions.Item label="Slot">{booking.scheduledDate?.slice(0, 10)} {booking.scheduledFromTime}–{booking.scheduledToTime}</Descriptions.Item>
              <Descriptions.Item label="Hero">{booking.assignedHero?.name ?? 'Unassigned'}</Descriptions.Item>
              <Descriptions.Item label="Payment">{booking.paymentMethod} / {booking.paymentStatus}{booking.cashSettled ? ' · settled' : ''}</Descriptions.Item>
              <Descriptions.Item label="Total">₹{booking.payableTotal}</Descriptions.Item>
              <Descriptions.Item label="Start OTP">{booking.startOtp ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Notes" span={2}>{booking.customerNotes || booking.adminNotes || '—'}</Descriptions.Item>
            </Descriptions>
            <Space wrap style={{ marginTop: 16 }}>
              <Button type="primary" disabled={!canAssign} onClick={() => setAssignOpen(true)}>Assign hero</Button>
              <Button disabled={!canAssign} loading={dispatchNow.isPending} onClick={() => dispatchNow.mutate()}>Queue dispatch</Button>
              <Button danger disabled={booking.status === 'CANCELLED' || booking.status === 'COMPLETED'} onClick={() => setCancelOpen(true)}>Cancel</Button>
            </Space>
          </>
        ) : null}
      </Card>
      <Card title="Items" style={{ marginTop: 16 }}>
        <Table
          rowKey="id"
          pagination={false}
          dataSource={booking?.items ?? []}
          columns={[
            { title: 'Service', dataIndex: 'name' },
            { title: 'Qty', dataIndex: 'quantity' },
            { title: 'Amount', dataIndex: 'totalAmount', render: (value: string) => `₹${value}` },
          ]}
        />
      </Card>
      <Card title="Timeline" style={{ marginTop: 16 }}>
        <Timeline
          items={(booking?.statusHistory ?? []).map((entry) => ({
            children: `${entry.fromStatus ?? 'NEW'} → ${entry.toStatus}${entry.reasonText ? ` (${entry.reasonText})` : ''}`,
          }))}
        />
      </Card>
      <Modal title="Assign hero" open={assignOpen} onCancel={() => setAssignOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values: { heroId: number; reason: string }) => assign.mutate(values)}>
          <Form.Item name="heroId" label="Eligible hero" rules={[{ required: true }]}>
            <Select
              loading={eligibleQuery.isLoading}
              options={(eligibleQuery.data ?? []).map((hero) => ({
                value: hero.heroId,
                label: `${hero.heroName ?? `#${hero.heroId}`} · ETA ${Math.round(hero.etaSeconds / 60)}m · ${hero.distanceMeters}m`,
              }))}
              notFoundContent="No eligible on-duty heroes for this slot."
            />
          </Form.Item>
          <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 3 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={assign.isPending} block>
            Assign
          </Button>
        </Form>
      </Modal>
      <Modal title="Cancel booking" open={cancelOpen} onCancel={() => setCancelOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values: { reason: string }) => cancel.mutate(values.reason)}>
          <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 3 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button danger htmlType="submit" loading={cancel.isPending} block>
            Confirm cancellation
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
