'use client';

import { Button, Card, Form, Input, InputNumber, Modal, Select, Switch, Table, Tabs, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type State = { id: number; name: string; code: string; isActive: boolean };
type City = { id: number; name: string; stateId: number; isActive: boolean };
type Hub = { id: number; name: string; cityId: number; address: string; latitude: string; longitude: string; isActive: boolean };

export default function GeographyPage() {
  const queryClient = useQueryClient();
  const [stateOpen, setStateOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);

  const states = useQuery({ queryKey: ['states'], queryFn: () => apiData<State[]>(api.get('/geography/states')) });
  const cities = useQuery({ queryKey: ['cities'], queryFn: () => apiData<City[]>(api.get('/geography/cities')) });
  const hubs = useQuery({ queryKey: ['hubs'], queryFn: () => apiData<Hub[]>(api.get('/geography/hubs')) });

  const createState = useMutation({
    mutationFn: (values: { name: string; code: string }) => apiData(api.post('/geography/states', values)),
    onSuccess: async () => {
      message.success('State created');
      setStateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['states'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const createCity = useMutation({
    mutationFn: (values: { name: string; stateId: number }) => apiData(api.post('/geography/cities', values)),
    onSuccess: async () => {
      message.success('City created');
      setCityOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['cities'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const createHub = useMutation({
    mutationFn: (values: { name: string; cityId: number; address: string; latitude: string; longitude: string }) =>
      apiData(api.post('/geography/hubs', values)),
    onSuccess: async () => {
      message.success('Hub created');
      setHubOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['hubs'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  return (
    <div>
      <Typography.Title level={3}>Geography</Typography.Title>
      <Tabs
        items={[
          {
            key: 'states',
            label: 'States',
            children: (
              <Card extra={<Button onClick={() => setStateOpen(true)}>Add state</Button>}>
                <Table
                  rowKey="id"
                  loading={states.isLoading}
                  dataSource={states.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No states yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Code', dataIndex: 'code' },
                    {
                      title: 'Active',
                      render: (_, row) => (
                        <Switch checked={row.isActive} onChange={() => api.patch(`/geography/states/${row.id}/toggle`).then(() => queryClient.invalidateQueries({ queryKey: ['states'] }))} />
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'cities',
            label: 'Cities',
            children: (
              <Card extra={<Button onClick={() => setCityOpen(true)}>Add city</Button>}>
                <Table
                  rowKey="id"
                  loading={cities.isLoading}
                  dataSource={cities.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No cities yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'State ID', dataIndex: 'stateId' },
                    {
                      title: 'Active',
                      render: (_, row) => (
                        <Switch checked={row.isActive} onChange={() => api.patch(`/geography/cities/${row.id}/toggle`).then(() => queryClient.invalidateQueries({ queryKey: ['cities'] }))} />
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'hubs',
            label: 'Hubs',
            children: (
              <Card extra={<Button onClick={() => setHubOpen(true)}>Add hub</Button>}>
                <Table
                  rowKey="id"
                  loading={hubs.isLoading}
                  dataSource={hubs.data ?? []}
                  pagination={false}
                  locale={{ emptyText: 'No hubs yet.' }}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Address', dataIndex: 'address' },
                    { title: 'Lat/Lng', render: (_, row) => `${row.latitude}, ${row.longitude}` },
                    {
                      title: 'Active',
                      render: (_, row) => (
                        <Switch checked={row.isActive} onChange={() => api.patch(`/geography/hubs/${row.id}/toggle`).then(() => queryClient.invalidateQueries({ queryKey: ['hubs'] }))} />
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
        ]}
      />
      <Modal title="New state" open={stateOpen} onCancel={() => setStateOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createState.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}><Input maxLength={5} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createState.isPending} block>Create</Button>
        </Form>
      </Modal>
      <Modal title="New city" open={cityOpen} onCancel={() => setCityOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createCity.mutate(values)}>
          <Form.Item name="stateId" label="State" rules={[{ required: true }]}>
            <Select options={(states.data ?? []).map((state) => ({ value: state.id, label: state.name }))} />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createCity.isPending} block>Create</Button>
        </Form>
      </Modal>
      <Modal title="New hub" open={hubOpen} onCancel={() => setHubOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createHub.mutate(values)}>
          <Form.Item name="cityId" label="City" rules={[{ required: true }]}>
            <Select options={(cities.data ?? []).map((city) => ({ value: city.id, label: city.name }))} />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="address" label="Address" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="latitude" label="Latitude" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="longitude" label="Longitude" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="checkinRadiusMeters" label="Check-in radius (m)"><InputNumber min={50} style={{ width: '100%' }} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createHub.isPending} block>Create</Button>
        </Form>
      </Modal>
    </div>
  );
}
