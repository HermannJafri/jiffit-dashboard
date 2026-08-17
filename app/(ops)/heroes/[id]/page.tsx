'use client';

import { useParams, useRouter } from 'next/navigation';
import { Alert, Button, Card, Descriptions, Form, Input, Modal, Space, Tag, Typography, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, apiData, apiErrorMessage } from '../../../../lib/api';

type Hero = {
  id: number;
  name: string | null;
  phone: string;
  email: string | null;
  status: string;
  dutyStatus: string;
  isBlacklisted: boolean;
  rejectionReason: string | null;
  city: { name: string } | null;
  hub: { name: string } | null;
  skills: Array<{ id: number; service: { name: string } }>;
  documents: Array<{ id: number; type?: string; documentType?: string; url?: string; fileUrl?: string }>;
};

export default function HeroDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);

  const query = useQuery({
    queryKey: ['hero', id],
    queryFn: () => apiData<Hero>(api.get(`/heroes/${id}`)),
    enabled: Number.isInteger(id),
  });

  const verify = useMutation({
    mutationFn: () => apiData(api.patch(`/heroes/${id}/verify`)),
    onSuccess: async () => {
      message.success('Hero verified');
      await queryClient.invalidateQueries({ queryKey: ['hero', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const reject = useMutation({
    mutationFn: (reason: string) => apiData(api.patch(`/heroes/${id}/reject`, { reason })),
    onSuccess: async () => {
      message.success('Hero rejected');
      setRejectOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['hero', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });
  const blacklist = useMutation({
    mutationFn: (blacklisted: boolean) => apiData(api.patch(`/heroes/${id}/blacklist`, { blacklisted, reason: blacklisted ? 'Dashboard blacklist' : undefined })),
    onSuccess: async () => {
      message.success('Updated');
      await queryClient.invalidateQueries({ queryKey: ['hero', id] });
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  const hero = query.data;
  if (query.isError) return <Alert type="error" message={apiErrorMessage(query.error)} />;

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => router.push('/heroes')}>Back</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>{hero?.name || 'Hero'}</Typography.Title>
        {hero ? <Tag>{hero.status}</Tag> : null}
      </Space>
      <Card loading={query.isLoading}>
        {hero ? (
          <>
            <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
              <Descriptions.Item label="Phone">{hero.phone}</Descriptions.Item>
              <Descriptions.Item label="Email">{hero.email ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Duty">{hero.dutyStatus}</Descriptions.Item>
              <Descriptions.Item label="City / hub">{hero.city?.name ?? '—'} / {hero.hub?.name ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Skills" span={2}>{(hero.skills ?? []).map((skill) => skill.service.name).join(', ') || '—'}</Descriptions.Item>
              <Descriptions.Item label="Documents" span={2}>{(hero.documents ?? []).length} on file</Descriptions.Item>
            </Descriptions>
            <Space wrap style={{ marginTop: 16 }}>
              <Button type="primary" disabled={hero.status === 'VERIFIED'} loading={verify.isPending} onClick={() => verify.mutate()}>Verify</Button>
              <Button onClick={() => setRejectOpen(true)}>Reject</Button>
              <Button danger={!hero.isBlacklisted} onClick={() => blacklist.mutate(!hero.isBlacklisted)}>
                {hero.isBlacklisted ? 'Remove blacklist' : 'Blacklist'}
              </Button>
            </Space>
          </>
        ) : null}
      </Card>
      <Modal title="Reject hero" open={rejectOpen} onCancel={() => setRejectOpen(false)} footer={null}>
        <Form layout="vertical" onFinish={(values: { reason: string }) => reject.mutate(values.reason)}>
          <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 3 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button danger htmlType="submit" loading={reject.isPending} block>Reject</Button>
        </Form>
      </Modal>
    </div>
  );
}
