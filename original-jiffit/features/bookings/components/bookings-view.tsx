"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Badge, Button, Result, Space, Tabs } from "antd";
import { FileDoneOutlined, FileTextOutlined, PlusOutlined } from "@ant-design/icons";
import { useAccess, useAllowedTabs } from "@/features/access/hooks/use-access";
import { getDashboardSocket } from "@/services/socket/dashboard-socket";
import { getBookingStats, getDispatchEngineStatus } from "../services/bookings-service";
import { BookingList } from "./booking-list";
import { BookingDetailDrawer } from "./booking-detail-drawer";
import { BookingMapTab } from "./booking-map-tab";
import { LiveTrackerTab } from "./live-tracker-tab";
import { LiveMapTab } from "@/features/heroes/components/live-map-tab";
import { CreateBookingDrawer } from "./create-booking-drawer";
import { SettleBookingDrawer } from "./settle-booking-drawer";
import { PackageList } from "./package-list";
import { PackageDetailDrawer } from "./package-detail-drawer";
import { SalesReportModal } from "./sales-report-modal";


export function BookingsView() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ["booking-stats"],
    queryFn: getBookingStats,
    refetchInterval: 30_000,
  });

  // Automatic assignment switched off is a state the whole office must see:
  // nothing reaches a hero unless someone assigns it.
  const { data: engine } = useQuery({
    queryKey: ["dispatch-engine-status"],
    queryFn: getDispatchEngineStatus,
    refetchInterval: 60_000,
  });

  // Real-time socket events from backend
  useEffect(() => {
    const socket = getDashboardSocket();

    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-stats"] });
      void queryClient.invalidateQueries({ queryKey: ["scheduled-dispatch"] });
      // An open booking and its start OTP, whose keys start with "booking" —
      // without this the code only appeared after closing and reopening it.
      void queryClient.invalidateQueries({ queryKey: ["booking"] });
    };

    // A hero reaching a dashboard booking's address is the moment the office
    // is about to get a call for the start OTP, so say so wherever they are.
    // Once per booking: later updates while the hero waits carry ARRIVED too.
    const announced = new Set<number>();
    const onUpdated = (data?: {
      id?: number;
      bookingNo?: string;
      status?: string;
      creationSource?: string;
      assignedHero?: { name?: string | null } | null;
    }) => {
      invalidate();
      if (!data?.id || data.status !== "ARRIVED" || data.creationSource !== "DASHBOARD") return;
      if (announced.has(data.id)) return;
      announced.add(data.id);
      void message.info(
        `${data.assignedHero?.name ?? "The hero"} has reached ${data.bookingNo ?? "a booking"} — the start OTP is ready in the booking.`,
        8,
      );
    };

    socket.on("booking:new", (data: { bookingNo: string; customerName: string }) => {
      void message.info(`New booking from ${data.customerName} (${data.bookingNo})`);
      invalidate();
    });

    socket.on("booking:updated", onUpdated);
    socket.on("booking:assigned", invalidate);
    socket.on("booking:cancelled", invalidate);
    socket.on("booking:dispatch_updated", invalidate);
    socket.on("booking:dispatch_shadow", invalidate);

    return () => {
      socket.off("booking:new");
      socket.off("booking:updated");
      socket.off("booking:assigned");
      socket.off("booking:cancelled");
      socket.off("booking:dispatch_updated");
      socket.off("booking:dispatch_shadow");
    };
  }, [queryClient, message]);

  const tabLabel = (label: string, count?: number) => (
    <Space size={4}>
      {label}
      {count !== undefined && count > 0 && <Badge count={count} size="small" />}
    </Space>
  );

  const tabItems = [
    { key: "all", label: tabLabel("All", stats?.total), children: <BookingList onSelect={setSelectedId} /> },
    {
      // Booked, online payment chosen, never confirmed — not a work queue.
      // The backend refuses to assign a hero to any of these
      // (scheduled-dispatch only ever picks up PENDING_ASSIGNMENT/ON_HOLD,
      // and a manual assign is refused directly), so this tab exists purely
      // so staff can find the customer and help — retry the link, or switch
      // them to Cash on Service — without a stuck booking hiding among 90k
      // others.
      key: "payment-issues",
      label: tabLabel("Payment Issues", stats?.paymentIssues),
      children: <BookingList statusFilter="PENDING_PAYMENT" onSelect={setSelectedId} />,
    },
    {
      // The key stays "inprogress" so the access already given for this tab still applies.
      key: "inprogress",
      label: (
        <Space size={6}>
          <Badge status="processing" />
          Live Tracker
        </Space>
      ),
      children: <LiveTrackerTab onSelect={setSelectedId} />,
    },
    // Where the heroes are, right next to what they are working on. The tab
    // used to live under Heroes; the component stays in that feature because
    // that is where the hero location data and its state belong.
    { key: "live-map", label: "Live Map", children: <LiveMapTab /> },
    {
      key: "packages",
      label: "Packages",
      children: <PackageList onSelect={setSelectedPackageId} />,
    },
    { key: "map", label: "Booking Map", children: <BookingMapTab onSelect={setSelectedId} /> },
  ];
  const allowedTabs = useAllowedTabs("/bookings", tabItems);
  const access = useAccess();
  const canCreate = access.can("bookings.create");
  // Its own right, not part of making a booking: this is the one way to put a
  // completed, paid job into the system without a hero or a payment ever
  // having passed through it.
  const canSettle = access.can("bookings.settle");

  return (
    <>
      {engine && !engine.settings.enabled ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message="Automatic assignment is off"
          description="New bookings are not being sent to heroes. Assign them by hand, or ask a super admin to turn it back on in Settings → Booking."
        />
      ) : null}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <Space>
          <Button icon={<FileTextOutlined />} onClick={() => setReportOpen(true)}>
            Sales Report
          </Button>
          {canSettle ? (
            <Button icon={<FileDoneOutlined />} onClick={() => setSettleOpen(true)}>
              Settle Offline Booking
            </Button>
          ) : null}
          {canCreate ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              New Booking
            </Button>
          ) : null}
        </Space>
      </div>

      {allowedTabs.length > 0 ? <Tabs items={allowedTabs} /> : <Result status="403" title="No booking tabs allowed" />}

      <BookingDetailDrawer bookingId={selectedId} onClose={() => setSelectedId(null)} />
      <PackageDetailDrawer
        packageId={selectedPackageId}
        onClose={() => setSelectedPackageId(null)}
        onSelectVisit={(bookingId) => setSelectedId(bookingId)}
      />
      <CreateBookingDrawer open={createOpen} onClose={() => setCreateOpen(false)} />
      <SettleBookingDrawer open={settleOpen} onClose={() => setSettleOpen(false)} />
      <SalesReportModal open={reportOpen} onClose={() => setReportOpen(false)} />
    </>
  );
}
