'use client';

import { useMemo, useState } from 'react';
import { Alert, Button, Card, DatePicker, Form, Input, InputNumber, Select, Space, Typography, message } from 'antd';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, apiData, apiErrorMessage } from '../../../../lib/api';

type City = { id: number; name: string };
type ServiceList = { services: Array<{ id: number; name: string; price: string | number | null; categoryId: number | null }> };
type Variant = { id: number; name: string; singlePrice: string | number | null; mrp: string | number | null };
type SlotResult = { time: string; available: boolean; displayTime?: string };

export default function NewBookingPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const cityId = Form.useWatch('cityId', form);
  const serviceId = Form.useWatch('serviceId', form);
  const date = Form.useWatch('scheduledDate', form);
  const [lat, setLat] = useState<number | undefined>();
  const [lng, setLng] = useState<number | undefined>();

  const cities = useQuery({
    queryKey: ['cities'],
    queryFn: () => apiData<City[]>(api.get('/geography/cities')),
  });
  const services = useQuery({
    queryKey: ['services-all'],
    queryFn: () => apiData<ServiceList>(api.get('/catalog/services', { params: { limit: 100 } })),
  });
  const variants = useQuery({
    queryKey: ['variants', serviceId],
    queryFn: () => apiData<Variant[]>(api.get('/catalog/variants', { params: { serviceId } })),
    enabled: Boolean(serviceId),
  });
  const slots = useQuery({
    queryKey: ['slots', cityId, date, serviceId, lat, lng],
    queryFn: () =>
      apiData<{ slots: SlotResult[] }>(
        api.get('/bookings/slots/availability', {
          params: {
            cityId,
            date: date?.format?.('YYYY-MM-DD') ?? date,
            serviceId,
            latitude: lat,
            longitude: lng,
          },
        }),
      ),
    enabled: Boolean(cityId && serviceId && date),
  });

  const create = useMutation({
    mutationFn: async (values: {
      cityId: number;
      customerName: string;
      customerPhone: string;
      serviceAddress: string;
      paymentMethod: string;
      scheduledDate: { format: (v: string) => string };
      scheduledFromTime: string;
      serviceId: number;
      serviceVariantId?: number;
      quantity: number;
      customerNotes?: string;
    }) => {
      const service = services.data?.services.find((row) => row.id === values.serviceId);
      const variant = variants.data?.find((row) => row.id === values.serviceVariantId);
      const name = variant ? `${service?.name ?? 'Service'} · ${variant.name}` : service?.name ?? 'Service';
      return apiData<{ id: number }>(
        api.post('/bookings', {
          cityId: values.cityId,
          customerName: values.customerName,
          customerPhone: values.customerPhone,
          serviceAddress: values.serviceAddress,
          latitude: lat,
          longitude: lng,
          paymentMethod: values.paymentMethod,
          scheduledDate: values.scheduledDate.format('YYYY-MM-DD'),
          scheduledFromTime: values.scheduledFromTime,
          customerNotes: values.customerNotes,
          items: [
            {
              serviceId: values.serviceId,
              serviceVariantId: values.serviceVariantId,
              name,
              quantity: values.quantity,
              unitPrice: 0,
              totalAmount: 0,
            },
          ],
        }),
      );
    },
    onSuccess: (booking) => {
      message.success('Booking created. Catalog prices were applied by the API.');
      router.push(`/bookings/${booking.id}`);
    },
    onError: (error) => message.error(apiErrorMessage(error)),
  });

  const availableSlots = useMemo(() => (slots.data?.slots ?? []).filter((slot) => slot.available), [slots.data]);

  return (
    <div>
      <Typography.Title level={3}>New booking</Typography.Title>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Payable totals come from the catalog. Client-entered prices are ignored."
      />
      <Card>
        <Form
          form={form}
          layout="vertical"
          initialValues={{ paymentMethod: 'CASH', quantity: 1 }}
          onFinish={(values) => create.mutate(values)}
        >
          <Form.Item name="cityId" label="City" rules={[{ required: true }]}>
            <Select options={(cities.data ?? []).map((city) => ({ value: city.id, label: city.name }))} />
          </Form.Item>
          <Form.Item name="customerName" label="Customer name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="customerPhone" label="Phone" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="serviceAddress" label="Service address" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <Space>
            <Form.Item label="Latitude">
              <InputNumber value={lat} onChange={(value) => setLat(value ?? undefined)} />
            </Form.Item>
            <Form.Item label="Longitude">
              <InputNumber value={lng} onChange={(value) => setLng(value ?? undefined)} />
            </Form.Item>
          </Space>
          <Form.Item name="serviceId" label="Service" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={(services.data?.services ?? []).map((service) => ({ value: service.id, label: service.name }))}
            />
          </Form.Item>
          <Form.Item name="serviceVariantId" label="Variant">
            <Select allowClear options={(variants.data ?? []).map((variant) => ({ value: variant.id, label: variant.name }))} />
          </Form.Item>
          <Form.Item name="quantity" label="Quantity" rules={[{ required: true }]}>
            <InputNumber min={1} />
          </Form.Item>
          <Form.Item name="scheduledDate" label="Date" rules={[{ required: true }]}>
            <DatePicker />
          </Form.Item>
          <Form.Item name="scheduledFromTime" label="Slot" rules={[{ required: true }]}>
            <Select
              loading={slots.isFetching}
              options={availableSlots.map((slot) => ({ value: slot.time, label: slot.displayTime ?? slot.time }))}
              notFoundContent={slots.isFetching ? 'Loading slots…' : 'No pool capacity for that date.'}
            />
          </Form.Item>
          <Form.Item name="paymentMethod" label="Payment" rules={[{ required: true }]}>
            <Select options={[{ value: 'CASH', label: 'Cash' }, { value: 'ONLINE', label: 'Online (Zoho)' }]} />
          </Form.Item>
          <Form.Item name="customerNotes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={create.isPending}>
            Create booking
          </Button>
        </Form>
      </Card>
    </div>
  );
}
