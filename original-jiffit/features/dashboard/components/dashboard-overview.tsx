"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Avatar, Button } from "antd";
import {
  ArrowRightOutlined,
  BarChartOutlined,
  CalendarOutlined,
  CustomerServiceOutlined,
  LockOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  chartChrome,
  chartSeries,
  palette,
  type SemanticPalette,
} from "@/constants/brand";
import type { CashPending } from "@/features/cash-collection/services/cash-service";
import type { TimeBucket } from "@/features/reports/types";
import { useAccess } from "@/features/access/hooks/use-access";
import { useAuthStore } from "@/stores/auth-store";
import { useThemeStore } from "@/stores/theme-store";
import type { ThemeMode } from "@/types";
import { DashboardPanel, PanelEmpty, PanelError, PanelLoading } from "./dashboard-panel";
import {
  BookingBreakdownCard, HeroCard, RevenueBreakdownCard, ScheduledWorkCard, type BookingsLink, type HomeBucketKey,
} from "./home-cards";
import { HomeFilters, type HomeFilterValue } from "./home-filters";
import { SourcesPanel } from "./sources-panel";
import { WhoBookedPanel } from "./who-booked-panel";
import { HeroLeaderboardPanel } from "./hero-leaderboard-panel";
import {
  fillDailySeries,
  loadCashOutstanding,
  loadCustomerGrowth,
  loadHomeBookings,
  loadHomeHeroes,
  loadHomeHeroLeaderboard,
  loadHomeScheduled,
  loadHomeSources,
  percentChange,
  presetRange,
  windowBetween,
} from "../services/dashboard-service";

// ── Formatting ─────────────────────────────────────────────────────────────

const INR = new Intl.NumberFormat("en-IN");

function formatCount(n: number): string {
  return INR.format(Math.round(n));
}

function formatINR(n: number): string {
  return `₹${INR.format(Math.round(n))}`;
}

function bucketLabel(bucket: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(bucket)) return dayjs(bucket).format("D MMM");
  if (/^\d{4}-\d{2}$/.test(bucket)) return dayjs(`${bucket}-01`).format("MMM YYYY");
  return bucket;
}

function formatDelta(delta: number | null): string {
  if (delta === null) return "new this period";
  if (Math.abs(delta) < 0.05) return "no change";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(Math.abs(delta) < 10 ? 1 : 0)}% vs previous`;
}

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function initials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
}

function tooltipProps(p: SemanticPalette) {
  return {
    contentStyle: {
      background: p.surfaceRaised,
      border: `1px solid ${p.border}`,
      borderRadius: 10,
      boxShadow: p.shadowRaised,
      fontSize: 12.5,
      padding: "8px 12px",
    },
    labelStyle: { color: p.text, fontWeight: 600, marginBottom: 4 },
    itemStyle: { color: p.textSecondary, padding: 0 },
  };
}

/** Two panels side by side, or one full-width when the role can only see one. */
function Split({
  main,
  side,
  variant = "2-1",
}: {
  main?: React.ReactNode;
  side?: React.ReactNode;
  variant?: "2-1" | "1-1";
}) {
  const present = [main, side].filter(Boolean);
  if (present.length === 0) return null;
  if (present.length === 1) return <>{present[0]}</>;
  return (
    <div className={variant === "2-1" ? "jf-grid-2-1" : "jf-grid-1-1"}>
      {main}
      {side}
    </div>
  );
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="jf-panel-link">
      {children} <ArrowRightOutlined />
    </Link>
  );
}

// ── Panels ─────────────────────────────────────────────────────────────────

function CashPanel({
  data,
  loading,
  error,
  onRetry,
}: {
  data?: CashPending;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const top = useMemo(
    () => (data?.heroes ?? []).slice().sort((a, b) => b.totalOwed - a.totalOwed).slice(0, 5),
    [data],
  );

  return (
    <DashboardPanel
      title="Cash with heroes"
      subtitle="Collected on cash bookings, not yet settled"
      extra={<PanelLink href="/cash-collection">Settle cash</PanelLink>}
      flush
    >
      {error ? (
        <PanelError onRetry={onRetry} />
      ) : loading || !data ? (
        <div style={{ padding: "0 20px" }}>
          <PanelLoading rows={5} />
        </div>
      ) : (
        <>
          <div style={{ padding: "0 20px 10px" }}>
            <div className="jf-big-number">{formatINR(data.totalPending)}</div>
            <div className="jf-big-caption">
              held by {formatCount(data.heroes.length)} {data.heroes.length === 1 ? "hero" : "heroes"}
            </div>
          </div>
          {top.length === 0 ? (
            <PanelEmpty>All cash is settled.</PanelEmpty>
          ) : (
            <div className="jf-list">
              {top.map((h) => (
                <div key={h.heroId} className="jf-list-row">
                  <Avatar size={32} src={h.profilePhotoUrl || undefined}>
                    {initials(h.name)}
                  </Avatar>
                  <div className="jf-list-main">
                    <div className="jf-list-title">{h.name ?? "Unnamed hero"}</div>
                    <div className="jf-list-sub">
                      {formatCount(h.bookingsCount)} {h.bookingsCount === 1 ? "booking" : "bookings"}
                      {h.phone ? ` · ${h.phone}` : ""}
                    </div>
                  </div>
                  <span className="jf-list-amount">{formatINR(h.totalOwed)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardPanel>
  );
}

function CustomerGrowthPanel({
  series,
  total,
  delta,
  loading,
  error,
  onRetry,
  mode,
}: {
  series: TimeBucket[];
  total: number;
  delta: number | null | undefined;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  mode: ThemeMode;
}) {
  const p = palette(mode);
  const chrome = chartChrome(mode);
  const color = chartSeries(mode)[1];

  return (
    <DashboardPanel
      title="New customers"
      subtitle={
        loading || error
          ? "Customer signups per day"
          : `${formatCount(total)} signed up${delta !== undefined ? ` · ${formatDelta(delta)}` : ""}`
      }
      extra={<PanelLink href="/reports/users">Users report</PanelLink>}
    >
      {error ? (
        <PanelError onRetry={onRetry} />
      ) : loading ? (
        <PanelLoading rows={6} />
      ) : total === 0 ? (
        <PanelEmpty>No new customers in this period.</PanelEmpty>
      ) : (
        <ResponsiveContainer width="100%" height={236}>
          <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={chrome.grid} />
            <XAxis
              dataKey="bucket"
              tickFormatter={bucketLabel}
              tick={{ fill: chrome.axis, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={28}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: chrome.axis, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <ChartTooltip
              {...tooltipProps(p)}
              cursor={{ fill: p.primarySoft }}
              labelFormatter={(label) => bucketLabel(String(label))}
              formatter={(value) => [formatCount(Number(value ?? 0)), "Signups"]}
            />
            <Bar dataKey="count" name="Signups" fill={color} radius={[4, 4, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardPanel>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

const QUICK_LINKS = [
  { href: "/bookings", label: "Bookings", icon: <CalendarOutlined /> },
  { href: "/heroes", label: "Heroes", icon: <ThunderboltOutlined /> },
  { href: "/customers", label: "Customers", icon: <TeamOutlined /> },
  { href: "/cash-collection", label: "Cash Collection", icon: <WalletOutlined /> },
  { href: "/support", label: "Support Chat", icon: <CustomerServiceOutlined /> },
  { href: "/reports", label: "Reports", icon: <BarChartOutlined /> },
];

export function DashboardOverview() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const mode = useThemeStore((s) => s.mode);
  // Home opens on today; 7, 30 and 90 days and any calendar range are one
  // click away, and a state or hub narrows the figures to one place.
  const [filters, setFilters] = useState<HomeFilterValue>(() => ({ preset: "today", ...presetRange("today") }));
  const win = useMemo(() => windowBetween(filters.from, filters.to), [filters.from, filters.to]);
  const todayKey = dayjs().format("YYYY-MM-DD");
  const homeFilters = { from: filters.from, to: filters.to, stateId: filters.stateId, hubId: filters.hubId };
  const rangeLabel =
    filters.from === filters.to
      ? filters.from === todayKey
        ? "today"
        : `on ${dayjs(filters.from).format("D MMM YYYY")}`
      : `${dayjs(filters.from).format("D MMM")} – ${dayjs(filters.to).format("D MMM YYYY")}`;

  // Every block on Home is granted on its own (Access Control → Overview → Home).
  const { can, canView } = useAccess();
  const canRevenue = can("home.revenue");
  const canBookingsTrend = can("home.bookings-trend");
  const canCustomers = can("home.customers");
  const canPipeline = can("home.pipeline");
  const canHeroes = can("home.heroes");
  const canCash = can("home.cash");
  const canSources = can("home.sources");
  const canLeaderboard = can("home.leaderboard");
  // The bookings card: the old trend key or the old pipeline key both open it.
  const canBookingCard = canBookingsTrend || canPipeline;
  const canReports = canRevenue || canBookingsTrend || canCustomers;
  const canBookings = canPipeline;

  // Range-driven report queries keep the previous range on screen while the
  // new one loads, so switching 7d → 30d doesn't flash every card to a skeleton.
  const customers = useQuery({
    queryKey: ["home", "customers", win.dateFrom, win.dateTo],
    queryFn: () => loadCustomerGrowth(win),
    enabled: canCustomers,
    placeholderData: keepPreviousData,
  });

  // The three cards and the two panels under them follow every filter.
  // Bookings and heroes are live, so they refresh each minute as work comes in.
  const homeBookings = useQuery({
    queryKey: ["home", "bookings-summary", filters.from, filters.to, filters.stateId, filters.hubId],
    queryFn: () => loadHomeBookings(homeFilters),
    enabled: canRevenue || canBookingCard,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
  // The same bookings card's people, counted by service date instead.
  const scheduled = useQuery({
    queryKey: ["home", "scheduled", filters.from, filters.to, filters.stateId, filters.hubId],
    queryFn: () => loadHomeScheduled(homeFilters),
    enabled: canRevenue || canBookingCard,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
  const heroSummary = useQuery({
    queryKey: ["home", "heroes", filters.from, filters.to, filters.stateId, filters.hubId],
    queryFn: () => loadHomeHeroes(homeFilters),
    enabled: canHeroes,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
  const sources = useQuery({
    queryKey: ["home", "sources", filters.from, filters.to, filters.stateId, filters.hubId],
    queryFn: () => loadHomeSources(homeFilters),
    enabled: canSources,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
  const leaderboard = useQuery({
    queryKey: ["home", "hero-leaderboard", filters.from, filters.to, filters.stateId, filters.hubId],
    queryFn: () => loadHomeHeroLeaderboard(homeFilters),
    enabled: canLeaderboard,
    placeholderData: keepPreviousData,
  });
  const cash = useQuery({
    queryKey: ["home", "cash"],
    queryFn: loadCashOutstanding,
    enabled: canCash,
    refetchInterval: 5 * 60_000,
  });

  const customerSeries = useMemo(
    () => (customers.data ? fillDailySeries(customers.data.current.series, win.dateFrom, win.dateTo) : []),
    [customers.data, win.dateFrom, win.dateTo],
  );
  // Signups are summed from the series rather than read from `summary`, so
  // the number is always "joined in this window" whatever `summary` counts.
  const signups = customerSeries.reduce((sum, b) => sum + b.count, 0);
  const prevSignups = (customers.data?.previous.series ?? []).reduce((sum, b) => sum + b.count, 0);

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "there";
  const hasAnyData = canReports || canBookings || canHeroes || canCash || canSources || canLeaderboard;
  const showFilters = canReports || canBookingCard || canHeroes || canSources || canLeaderboard;
  const quickLinks = QUICK_LINKS.filter((l) => canView(l.href));

  // Each card opens Bookings holding what it counted: the same dates, read
  // the same way (made on, or due on), state and hub, and the row's group.
  const BUCKET_STATUS: Record<HomeBucketKey, string> = {
    completed: "COMPLETED", processing: "PROCESSING_ANY", pending: "PENDING_ANY", cancelled: "CANCELLED_ANY",
  };
  const bookingsLink = (basis: "BOOKED" | "JOB"): BookingsLink => (bucket) => {
    const query = new URLSearchParams({ from: filters.from, to: filters.to, basis, kind: "SINGLE" });
    if (bucket) query.set("status", BUCKET_STATUS[bucket]);
    if (filters.stateId || filters.hubId) {
      query.set("region", "home");
      if (filters.stateId) query.set("stateId", String(filters.stateId));
      if (filters.hubId) query.set("hubId", String(filters.hubId));
    }
    return `/bookings?${query.toString()}`;
  };

  const kpis: React.ReactNode[] = [];
  // Three cards across the top: what came in, how many bookings, who is working.
  if (canRevenue) {
    kpis.push(
      <RevenueBreakdownCard
        key="revenue"
        data={homeBookings.data}
        loading={homeBookings.isLoading}
        error={homeBookings.isError}
        rangeLabel={rangeLabel}
        link={canView("/bookings") ? bookingsLink("BOOKED") : undefined}
      />,
    );
  }
  if (canBookingCard) {
    kpis.push(
      <BookingBreakdownCard
        key="bookings"
        data={homeBookings.data}
        loading={homeBookings.isLoading}
        error={homeBookings.isError}
        rangeLabel={rangeLabel}
        link={canView("/bookings") ? bookingsLink("BOOKED") : undefined}
      />,
    );
  }
  if (canRevenue || canBookingCard) {
    kpis.push(
      <ScheduledWorkCard
        key="scheduled"
        data={scheduled.data}
        loading={scheduled.isLoading}
        error={scheduled.isError}
        rangeLabel={rangeLabel}
        link={canView("/bookings") ? bookingsLink("JOB") : undefined}
      />,
    );
  }
  if (canHeroes) {
    kpis.push(
      <HeroCard
        key="heroes"
        data={heroSummary.data}
        loading={heroSummary.isLoading}
        error={heroSummary.isError}
        rangeLabel={rangeLabel}
      />,
    );
  }

  return (
    <div className="jf-overview">
      <div className="jf-overview-hero">
        <div>
          <h2 className="jf-overview-greeting">
            {greeting(dayjs().hour())}, {firstName}
          </h2>
          <p className="jf-overview-date">
            {dayjs().format("dddd, D MMMM YYYY")}
            {showFilters ? ` · showing ${rangeLabel}` : ""}
          </p>
        </div>
        <div className="jf-overview-actions">
          {showFilters ? <HomeFilters value={filters} onChange={setFilters} /> : null}
          {canView("/bookings") ? (
            <Button type="primary" icon={<CalendarOutlined />} onClick={() => router.push("/bookings")}>
              Manage bookings
            </Button>
          ) : null}
        </div>
      </div>

      {!hasAnyData ? (
        <DashboardPanel title="Nothing to show yet">
          <PanelEmpty>
            <div style={{ maxWidth: 420 }}>
              <LockOutlined style={{ fontSize: 22, marginBottom: 8 }} />
              <div>
                None of the Home blocks have been given to you yet. A
                super admin can grant access under <strong>Admin → Access Control</strong>.
              </div>
            </div>
          </PanelEmpty>
        </DashboardPanel>
      ) : null}

      {kpis.length > 0 ? <div className="jf-kpi-grid">{kpis}</div> : null}

      {/* Who placed the bookings beside where they came from: both read the
          bookings made in these dates, so they sit together as one row. */}
      <Split
        variant="1-1"
        main={
          canBookingCard && (
            <WhoBookedPanel
              data={homeBookings.data}
              loading={homeBookings.isLoading}
              error={homeBookings.isError}
              onRetry={() => void homeBookings.refetch()}
              rangeLabel={rangeLabel}
            />
          )
        }
        side={
          canSources && (
            <SourcesPanel
              data={sources.data}
              loading={sources.isLoading}
              error={sources.isError}
              onRetry={() => void sources.refetch()}
              rangeLabel={rangeLabel}
            />
          )
        }
      />

      {canLeaderboard ? (
        <HeroLeaderboardPanel
          heroes={leaderboard.data ?? []}
          loading={leaderboard.isLoading}
          error={leaderboard.isError}
          onRetry={() => void leaderboard.refetch()}
          rangeLabel={rangeLabel}
        />
      ) : null}

      <Split
        variant="1-1"
        main={
          canCash && (
            <CashPanel
              data={cash.data}
              loading={cash.isLoading}
              error={cash.isError}
              onRetry={() => void cash.refetch()}
            />
          )
        }
        side={
          canCustomers && (
            <CustomerGrowthPanel
              series={customerSeries}
              total={signups}
              delta={customers.data ? percentChange(signups, prevSignups) : undefined}
              loading={customers.isLoading}
              error={customers.isError}
              onRetry={() => void customers.refetch()}
              mode={mode}
            />
          )
        }
      />

      {quickLinks.length > 0 ? (
        <>
          <div className="jf-section-label">Jump to</div>
          <div className="jf-quick-grid">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href} className="jf-quick">
                <span className="jf-quick-icon">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>
        </>
      ) : null}

      <p className="jf-footnote">
        The revenue and bookings cards and bookings by source count bookings made in the chosen dates and
        place; the hero leaderboard counts jobs finished in those dates, whenever they were booked, and the incentive credited in them; the scheduled
        work card counts bookings whose service date is in those dates,
        whenever they were made; the heroes card counts attendance on those dates exactly as Hero Attendance
        does. The trend charts follow the dates and your own regions.
      </p>
    </div>
  );
}
