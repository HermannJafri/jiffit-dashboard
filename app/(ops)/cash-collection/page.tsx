'use client';

import { Button, Table, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type Booking = {
  id: number;
  bookingNo: string;
  customerName: string;
  payableTotal: string;
  status: string;
  cashSettled: boolean;
  scheduledDate: string | null;
};

export default function CashCollectionPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['cash-collection'],
    queryFn: () =>
      apiData<{ bookings: Booking[]; total: number }>(
        api.get('/bookings', { params: { paymentMethod: 'CASH', cashSettled: 'false', limit: 50 } }),
      ),
  });
  const settle = useMutation({
    mutationFn: (bookingId: number) => apiData(api.post('/payments/cash-collection/settle', { bookingId })),
    onSuccess: async () => {
      message.success('Cash settled');
      await queryClient.invalidateQueries({ queryKey: ['cash-collection'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <Typography.Title level={3}>Cash collection</Typography.Title>
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.bookings ?? []}
        locale={{ emptyText: 'No unsettled cash bookings.' }}
        columns={[
          { title: 'No', dataIndex: 'bookingNo' },
          { title: 'Customer', dataIndex: 'customerName' },
          { title: 'Status', dataIndex: 'status', render: (value: string) => <Tag>{value}</Tag> },
          { title: 'Amount', dataIndex: 'payableTotal', render: (value: string) => `₹${value}` },
          {
            title: '',
            render: (_, row) => (
              <Button type="primary" loading={settle.isPending} onClick={() => settle.mutate(row.id)}>
                Settle
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
