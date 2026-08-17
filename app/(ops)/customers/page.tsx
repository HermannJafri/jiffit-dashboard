'use client';

import { useState } from 'react';
import { Input, Table, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api, apiData } from '../../../lib/api';

type Customer = {
  id: number;
  name: string | null;
  phone: string;
  email: string | null;
  createdAt: string;
  _count: { bookings: number; addresses: number };
};

export default function CustomersPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['customers', q, page],
    queryFn: () =>
      apiData<{ total: number; customers: Customer[] }>(api.get('/customers', { params: { q: q || undefined, page, limit: 20 } })),
  });

  return (
    <div>
      <Typography.Title level={3}>Customers</Typography.Title>
      <Input.Search allowClear placeholder="Name or phone" style={{ maxWidth: 320, marginBottom: 16 }} onSearch={(value) => { setQ(value); setPage(1); }} />
      <Table
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.customers ?? []}
        pagination={{ current: page, total: query.data?.total ?? 0, pageSize: 20, onChange: setPage }}
        locale={{ emptyText: 'No customers yet.' }}
        columns={[
          { title: 'Name', dataIndex: 'name', render: (value: string | null) => value || '—' },
          { title: 'Phone', dataIndex: 'phone' },
          { title: 'Email', dataIndex: 'email', render: (value: string | null) => value || '—' },
          { title: 'Bookings', render: (_, row) => row._count.bookings },
          { title: 'Addresses', render: (_, row) => row._count.addresses },
        ]}
      />
    </div>
  );
}
