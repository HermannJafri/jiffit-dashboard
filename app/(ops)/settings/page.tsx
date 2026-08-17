'use client';

import { Button, Form, Input, Select, Switch, Table, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type Setting = {
  key: string;
  value: string;
  type: string;
  category: string;
  label: string;
  isPublic: boolean;
};

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiData<Setting[]>(api.get('/settings')),
  });
  const save = useMutation({
    mutationFn: (values: Setting) => apiData(api.put('/settings', values)),
    onSuccess: async () => {
      message.success('Setting saved');
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <Typography.Title level={3}>Settings</Typography.Title>
      <Form
        layout="inline"
        style={{ marginBottom: 24 }}
        initialValues={{ type: 'STRING', category: 'booking', isPublic: false }}
        onFinish={(values: Setting) => save.mutate(values)}
      >
        <Form.Item name="key" rules={[{ required: true }]}><Input placeholder="key e.g. booking.bufferMinutes" /></Form.Item>
        <Form.Item name="label" rules={[{ required: true }]}><Input placeholder="Label" /></Form.Item>
        <Form.Item name="value" rules={[{ required: true }]}><Input placeholder="Value" /></Form.Item>
        <Form.Item name="category" rules={[{ required: true }]}><Input placeholder="category" /></Form.Item>
        <Form.Item name="type"><Select style={{ width: 120 }} options={['STRING', 'NUMBER', 'BOOLEAN', 'JSON'].map((value) => ({ value, label: value }))} /></Form.Item>
        <Form.Item name="isPublic" valuePropName="checked"><Switch checkedChildren="public" /></Form.Item>
        <Button type="primary" htmlType="submit" loading={save.isPending}>Save</Button>
      </Form>
      <Table
        rowKey="key"
        loading={query.isLoading}
        dataSource={query.data ?? []}
        locale={{ emptyText: 'No settings yet. Seed creates booking.bufferMinutes.' }}
        columns={[
          { title: 'Key', dataIndex: 'key' },
          { title: 'Label', dataIndex: 'label' },
          { title: 'Value', dataIndex: 'value' },
          { title: 'Category', dataIndex: 'category' },
          { title: 'Public', dataIndex: 'isPublic', render: (value: boolean) => (value ? 'Yes' : 'No') },
        ]}
      />
    </div>
  );
}
