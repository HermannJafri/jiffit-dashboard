'use client';

import { Button, Card, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Table, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api, apiData, apiErrorMessage } from '../../../lib/api';

type Hub = { id: number; name: string };
type Schedule = { id: number; name: string; shiftStart: string; shiftEnd: string };
type Group = {
  id: number;
  name: string;
  isActive: boolean;
  hub: { id: number; name: string };
  services: Array<{ service: { id: number; name: string } }>;
  schedules: Array<{ workSchedule: Schedule }>;
};
type Daily = { id: number; groupId: number; capacityDate: string; workScheduleId: number; heroCount: number; workSchedule: Schedule };
type ServiceList = { services: Array<{ id: number; name: string }> };

export default function CapacityPage() {
  const queryClient = useQueryClient();
  const [hubId, setHubId] = useState<number | undefined>();
  const [groupId, setGroupId] = useState<number | undefined>();
  const [weekStart, setWeekStart] = useState(dayjs().startOf('week').add(1, 'day'));
  const [groupOpen, setGroupOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const hubs = useQuery({ queryKey: ['hubs'], queryFn: () => apiData<Hub[]>(api.get('/geography/hubs')) });
  const schedules = useQuery({ queryKey: ['schedules'], queryFn: () => apiData<Schedule[]>(api.get('/capacity/schedules')) });
  const groups = useQuery({
    queryKey: ['capacity-groups', hubId],
    queryFn: () => apiData<Group[]>(api.get('/capacity/groups', { params: { hubId } })),
  });
  const services = useQuery({
    queryKey: ['services'],
    queryFn: () => apiData<ServiceList>(api.get('/catalog/services', { params: { limit: 100 } })),
  });
  const dateFrom = weekStart.format('YYYY-MM-DD');
  const dateTo = weekStart.add(6, 'day').format('YYYY-MM-DD');
  const daily = useQuery({
    queryKey: ['capacity-daily', groupId, dateFrom, dateTo],
    queryFn: () => apiData<Daily[]>(api.get('/capacity/daily', { params: { groupId, dateFrom, dateTo } })),
    enabled: Boolean(groupId),
  });

  const createGroup = useMutation({
    mutationFn: (values: { hubId: number; name: string; serviceIds: number[]; workScheduleIds: number[] }) =>
      apiData(api.post('/capacity/groups', values)),
    onSuccess: async () => {
      message.success('Capacity group created');
      setGroupOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['capacity-groups'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const createSchedule = useMutation({
    mutationFn: (values: { name: string; shiftStart: string; shiftEnd: string }) => apiData(api.post('/capacity/schedules', values)),
    onSuccess: async () => {
      message.success('Shift created');
      setScheduleOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const saveDaily = useMutation({
    mutationFn: (input: { groupId: number; capacityDate: string; workScheduleId: number; heroCount: number }) =>
      apiData(api.put('/capacity/daily', input)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['capacity-daily'] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  const selectedGroup = groups.data?.find((group) => group.id === groupId);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => weekStart.add(index, 'day')), [weekStart]);

  return (
    <div>
      <Typography.Title level={3}>Capacity</Typography.Title>
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          placeholder="Hub"
          style={{ width: 220 }}
          options={(hubs.data ?? []).map((hub) => ({ value: hub.id, label: hub.name }))}
          onChange={(value) => { setHubId(value); setGroupId(undefined); }}
        />
        <Select
          placeholder="Capacity group"
          style={{ width: 260 }}
          value={groupId}
          options={(groups.data ?? []).map((group) => ({ value: group.id, label: group.name }))}
          onChange={setGroupId}
        />
        <DatePicker value={weekStart} onChange={(value) => value && setWeekStart(value.startOf('week').add(1, 'day'))} />
        <Button onClick={() => setGroupOpen(true)}>New group</Button>
        <Button onClick={() => setScheduleOpen(true)}>New day shift</Button>
      </Space>
      <Card title={selectedGroup ? `${selectedGroup.name} · ${selectedGroup.hub.name}` : 'Select a group'}>
        {!groupId ? (
          <Typography.Text type="secondary">Create a hub capacity group, then set daily hero counts. Those counts drive customer slot availability.</Typography.Text>
        ) : (
          <Table
            rowKey="id"
            pagination={false}
            dataSource={selectedGroup?.schedules.map((link) => link.workSchedule) ?? schedules.data ?? []}
            columns={[
              { title: 'Shift', dataIndex: 'name' },
              { title: 'Window', render: (_, row) => `${row.shiftStart}–${row.shiftEnd}` },
              ...days.map((day) => ({
                title: day.format('ddd DD'),
                render: (_: unknown, schedule: Schedule) => {
                  const existing = daily.data?.find(
                    (row) => row.workScheduleId === schedule.id && row.capacityDate.slice(0, 10) === day.format('YYYY-MM-DD'),
                  );
                  return (
                    <InputNumber
                      min={0}
                      size="small"
                      defaultValue={existing?.heroCount ?? 0}
                      onBlur={(event) => {
                        const heroCount = Number((event.target as HTMLInputElement).value);
                        if (!groupId || !Number.isFinite(heroCount)) return;
                        saveDaily.mutate({
                          groupId,
                          capacityDate: day.format('YYYY-MM-DD'),
                          workScheduleId: schedule.id,
                          heroCount,
                        });
                      }}
                    />
                  );
                },
              })),
            ]}
          />
        )}
      </Card>
      <Modal title="New capacity group" open={groupOpen} onCancel={() => setGroupOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values) => createGroup.mutate(values)}>
          <Form.Item name="hubId" label="Hub" rules={[{ required: true }]}>
            <Select options={(hubs.data ?? []).map((hub) => ({ value: hub.id, label: hub.name }))} />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="serviceIds" label="Services" rules={[{ required: true }]}>
            <Select mode="multiple" options={(services.data?.services ?? []).map((service) => ({ value: service.id, label: service.name }))} />
          </Form.Item>
          <Form.Item name="workScheduleIds" label="Shifts">
            <Select mode="multiple" options={(schedules.data ?? []).map((schedule) => ({ value: schedule.id, label: `${schedule.name} ${schedule.shiftStart}–${schedule.shiftEnd}` }))} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={createGroup.isPending} block>Create</Button>
        </Form>
      </Modal>
      <Modal title="New day shift" open={scheduleOpen} onCancel={() => setScheduleOpen(false)} footer={null}>
        <Form layout="vertical" initialValues={{ shiftStart: '09:30', shiftEnd: '18:30' }} onFinish={(values) => createSchedule.mutate(values)}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="shiftStart" label="Start (HH:mm)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="shiftEnd" label="End (HH:mm)" rules={[{ required: true }]}><Input /></Form.Item>
          <Button type="primary" htmlType="submit" loading={createSchedule.isPending} block>Create</Button>
        </Form>
      </Modal>
    </div>
  );
}
