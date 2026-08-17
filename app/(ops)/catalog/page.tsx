'use client';

import { Button, Card, Form, Input, InputNumber, Modal, Space, Switch, Table, Tabs, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type Category = { id: number; name: string; isActive: boolean; _count?: { services: number } };
type Group = { id: number; name: string; isActive: boolean };
type Service = { id: number; name: string; price: string | number | null; isActive: boolean; duration: number | null };
type Variant = { id: number; name: string; singlePrice: string | number | null; durationMinutes: number; isActive: boolean };

export default function CatalogPage() {
  const queryClient = useQueryClient();
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [variantOpen, setVariantOpen] = useState(false);

  const categories = useQuery({ queryKey: ['categories'], queryFn: () => apiData<Category[]>(api.get('/catalog/categories')) });
  const groups = useQuery({ queryKey: ['groups'], queryFn: () => apiData<Group[]>(api.get('/catalog/groups')) });
  const services = useQuery({
    queryKey: ['services'],
    queryFn: () => apiData<{ services: Service[] }>(api.get('/catalog/services', { params: { limit: 100 } })),
  });
  const variants = useQuery({
    queryKey: ['variants', serviceId],
    queryFn: () => apiData<Variant[]>(api.get('/catalog/variants', { params: { serviceId } })),
    enabled: Boolean(serviceId),
  });

  const createCategory = useMutation({
    mutationFn: (values: { name: string }) => apiData(api.post('/catalog/categories', values)),
    onSuccess: async () => {
      message.success('Category created');
      setCategoryOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const createService = useMutation({
    mutationFn: (values: { name: string; price?: number; duration?: number }) => apiData(api.post('/catalog/services', values)),
    onSuccess: async () => {
      message.success('Service created');
      setServiceOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['services'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const createVariant = useMutation({
    mutationFn: (values: { name: string; singlePrice?: number; durationMinutes?: number }) =>
      apiData(api.post('/catalog/variants', { ...values, serviceId })),
    onSuccess: async () => {
      message.success('Variant created');
      setVariantOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['variants', serviceId] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <Typography.Title level={3}>Catalog</Typography.Title>
      <Tabs
        items={[
          {
            key: 'categories',
            label: 'Categories',
            children: (
              <Card extra={<Button onClick={() => setCategoryOpen(true)}>Add category</Button>}>
                <Table
                  rowKey="id"
                  loading={categories.isLoading}
                  dataSource={categories.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No categories yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Services', render: (_, row) => row._count?.services ?? 0 },
                    {
                      title: 'Active',
                      render: (_, row) => (
                        <Switch
                          checked={row.isActive}
                          onChange={() => api.patch(`/catalog/categories/${row.id}/toggle`).then(() => queryClient.invalidateQueries({ queryKey: ['categories'] }))}
                        />
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'groups',
            label: 'Groups',
            children: (
              <Card>
                <Table
                  rowKey="id"
                  loading={groups.isLoading}
                  dataSource={groups.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No groups yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Active', dataIndex: 'isActive', render: (value: boolean) => (value ? 'Yes' : 'No') },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'services',
            label: 'Services',
            children: (
              <Card extra={<Button onClick={() => setServiceOpen(true)}>Add service</Button>}>
                <Table
                  rowKey="id"
                  loading={services.isLoading}
                  dataSource={services.data?.services ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No services yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Price', dataIndex: 'price', render: (value: string | number | null) => (value == null ? '—' : `₹${value}`) },
                    { title: 'Duration', dataIndex: 'duration', render: (value: number | null) => (value ? `${value} min` : '—') },
                    {
                      title: 'Active',
                      render: (_, row) => (
                        <Switch
                          checked={row.isActive}
                          onChange={() => api.patch(`/catalog/services/${row.id}/toggle`).then(() => queryClient.invalidateQueries({ queryKey: ['services'] }))}
                        />
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'variants',
            label: 'Variants',
            children: (
              <Card
                extra={
                  <Space>
                    <Button disabled={!serviceId} onClick={() => setVariantOpen(true)}>Add variant</Button>
                  </Space>
                }
              >
                <Form layout="inline" style={{ marginBottom: 16 }}>
                  <Form.Item label="Service">
                    <select
                      value={serviceId ?? ''}
                      onChange={(event) => setServiceId(event.target.value ? Number(event.target.value) : null)}
                      style={{ minWidth: 240, padding: 8, borderRadius: 8 }}
                    >
                      <option value="">Select a service</option>
                      {(services.data?.services ?? []).map((service) => (
                        <option key={service.id} value={service.id}>{service.name}</option>
                      ))}
                    </select>
                  </Form.Item>
                </Form>
                <Table
                  rowKey="id"
                  loading={variants.isFetching}
                  dataSource={variants.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'Pick a service to manage variants.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Single price', dataIndex: 'singlePrice', render: (value: string | number | null) => (value == null ? '—' : `₹${value}`) },
                    { title: 'Duration', dataIndex: 'durationMinutes', render: (value: number) => `${value} min` },
                  ]}
                />
              </Card>
            ),
          },
        ]}
      />
      <Modal title="New category" open={categoryOpen} onCancel={() => setCategoryOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values: { name: string }) => createCategory.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createCategory.isPending} block>Create</Button>
        </Form>
      </Modal>
      <Modal title="New service" open={serviceOpen} onCancel={() => setServiceOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createService.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="price" label="Price"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="duration" label="Duration (minutes)"><InputNumber min={15} style={{ width: '100%' }} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createService.isPending} block>Create</Button>
        </Form>
      </Modal>
      <Modal title="New variant" open={variantOpen} onCancel={() => setVariantOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createVariant.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="singlePrice" label="Single price"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="durationMinutes" label="Duration (minutes)"><InputNumber min={15} style={{ width: '100%' }} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createVariant.isPending} block>Create</Button>
        </Form>
      </Modal>
    </div>
  );
}
