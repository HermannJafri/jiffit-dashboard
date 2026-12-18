"use client";

import Link from "next/link";
import { Skeleton } from "antd";
import { CalendarOutlined, RightOutlined, RiseOutlined, ScheduleOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { palette, statusColor } from "@/constants/brand";
import { useThemeStore } from "@/stores/theme-store";
import type { HomeBookingSummary, HomeHeroSummary, HomeScheduledSummary } from "../services/dashboard-service";

/**
 * The three cards across the top of Home: what came in, how many bookings,
 * and who is working today. Same shell as KpiCard (the .jf-kpi styles), with
 * the parts of the total listed under it, so the three read as one row.
 */

const INR = new Intl.NumberFormat("en-IN");
const count = (n: number) => INR.format(Math.round(n));

/** Indian short scale — ₹4.2K, ₹3.1L, ₹1.2Cr — as on the rest of Home. */
function rupees(n: number): string {
  const abs = Math.abs(n);
  const short = (v: number, unit: string) => `₹${v >= 100 ? Math.round(v) : Number(v.toFixed(1))}${unit}`;
  if (abs >= 1e7) return short(n / 1e7, "Cr");
  if (abs >= 1e5) return short(n / 1e5, "L");
  if (abs >= 1e3) return short(n / 1e3, "K");
  return `₹${INR.format(Math.round(n))}`;
}

/**
 * The same figure written out in full — ₹77,64,475 beside ₹77.6L.
 *
 * The short form is what you read at a glance; the exact one is what gets
 * checked against the old dashboard, and having to hover or open a report to
 * see it made every comparison slower than it needed to be.
 */
function rupeesExact(n: number): string {
  return `₹${INR.format(Math.round(n))}`;
}

interface BreakdownRow {
  key: string;
  label: string;
  value: string;
  color: string;
  /** 0..1 of the card's total, drawn as the bar under the row. */
  share: number;
  /** The same value written out in full, under the short one. */
  exact?: string;
  sub?: React.ReactNode;
  /** Opens just this part — Bookings narrowed to these bookings. */
  href?: string;
}

/** Home's four groups, as the bookings a card's row opens. */
export type HomeBucketKey = "completed" | "processing" | "pending" | "cancelled";
/** Where a card and its rows lead; built by Home from its own dates, state and hub. */
export type BookingsLink = (bucket?: HomeBucketKey) => string;

/** Gives each row its own link, for a card whose rows are Home's four groups. */
function linkRows(rows: BreakdownRow[], link?: BookingsLink): BreakdownRow[] {
  return link ? rows.map((row) => ({ ...row, href: link(row.key as HomeBucketKey) })) : rows;
}

function BreakdownCard({
  title,
  icon,
  color,
  value,
  exact,
  caption,
  rows,
  loading,
  error,
  href,
}: {
  title: string;
  icon: React.ReactNode;
  color: string;
  value: string;
  exact?: string;
  caption: React.ReactNode;
  rows: BreakdownRow[];
  loading: boolean;
  error: boolean;
  href?: string;
}) {
  // Rows with their own links make the card several links, not one: the top
  // opens the whole, each row only its part. A link cannot hold another.
  const split = rows.some((row) => row.href);
  const top = (
    <>
      <div className="jf-kpi-head">
        <span className="jf-kpi-icon">{icon}</span>
        <span className="jf-kpi-title">{title}</span>
        {href ? <RightOutlined className="jf-kpi-chevron" /> : null}
      </div>

      {loading ? (
        <Skeleton.Input active size="small" style={{ marginTop: 14, width: 120, height: 28 }} />
      ) : (
        <div className="jf-kpi-value">{error ? "—" : value}</div>
      )}
      {!loading && !error && exact ? <div className="jf-kpi-exact">{exact}</div> : null}
      <div className="jf-kpi-caption">{error ? "Couldn't load" : caption}</div>
    </>
  );
  const card = (
    <div className="jf-kpi jf-kpi-breakdown" style={{ "--kpi-color": color } as React.CSSProperties}>
      {split && href ? (
        <Link href={href} className="jf-kpi-top-link" aria-label={`${title}: ${value}. Open ${title}`}>
          {top}
        </Link>
      ) : (
        top
      )}

      {loading ? (
        <Skeleton active title={false} paragraph={{ rows: 4 }} style={{ marginTop: 14 }} />
      ) : error ? null : (
        <div className="jf-breakdown">
          {rows.map((row) => {
            const body = (
              <>
                <span className="jf-pipeline-label">
                  <i className="jf-dot" style={{ "--dot-color": row.color } as React.CSSProperties} />
                  {row.label}
                </span>
                <span className="jf-pipeline-value">
                  {row.value}
                  {row.exact ? <span className="jf-pipeline-exact">{row.exact}</span> : null}
                </span>
                <div className="jf-pipeline-track">
                  <div
                    className="jf-pipeline-fill"
                    style={
                      {
                        width: `${Math.max(0, Math.min(1, row.share)) * 100}%`,
                        "--bar-color": row.color,
                      } as React.CSSProperties
                    }
                  />
                </div>
                {row.sub ? <div className="jf-breakdown-sub">{row.sub}</div> : null}
              </>
            );
            return row.href ? (
              <Link key={row.key} href={row.href} className="jf-breakdown-row jf-breakdown-link" aria-label={`${row.label}: ${row.value}`}>
                {body}
              </Link>
            ) : (
              <div key={row.key} className="jf-breakdown-row">
                {body}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return href && !split ? (
    <Link href={href} className="jf-kpi-link" aria-label={`${title}: ${value}. Open ${title}`}>
      {card}
    </Link>
  ) : (
    card
  );
}

/**
 * Rupees of the bookings made in the chosen dates, split by where each one
 * stands now.
 *
 * "Booked value", not revenue: work that was cancelled is in this total, the
 * same as the old admin's Orders Overview counted it, because the question is
 * how much work came in — and the rows below say how much of it survived. The
 * Sales report answers the other question, what was actually billed.
 */
export function RevenueBreakdownCard({
  data,
  loading,
  error,
  rangeLabel,
  link,
}: {
  data?: HomeBookingSummary;
  loading: boolean;
  error: boolean;
  rangeLabel: string;
  link?: BookingsLink;
}) {
  const mode = useThemeStore((s) => s.mode);
  const money = data?.money ?? null;
  const total = money?.total ?? 0;
  const share = (v: number) => (total > 0 ? v / total : 0);

  const rows: BreakdownRow[] = money
    ? [
        {
          key: "completed",
          label: "Completed",
          value: rupees(money.completed),
          exact: rupeesExact(money.completed),
          color: statusColor("success", mode),
          share: share(money.completed),
          sub: `Cash ${rupees(money.completedCash)} · Online ${rupees(money.completedOnline)}${
            money.completedNotRecorded > 0 ? ` · Not recorded ${rupees(money.completedNotRecorded)}` : ""
          }`,
        },
        {
          key: "processing",
          label: "Processing",
          value: rupees(money.processing),
          exact: rupeesExact(money.processing),
          color: statusColor("active", mode),
          share: share(money.processing),
        },
        {
          key: "pending",
          label: "Pending",
          value: rupees(money.pending),
          exact: rupeesExact(money.pending),
          color: statusColor("pending", mode),
          share: share(money.pending),
        },
        {
          key: "cancelled",
          label: "Cancelled",
          value: rupees(money.cancelled),
          exact: rupeesExact(money.cancelled),
          color: statusColor("danger", mode),
          share: share(money.cancelled),
        },
      ]
    : [];

  return (
    <BreakdownCard
      title="Booked value"
      icon={<RiseOutlined />}
      color={palette(mode).primary}
      value={rupees(total)}
      exact={rupeesExact(total)}
      caption={
        <>
          Bookings made {rangeLabel}
          {money && money.packagesSold > 0 ? ` · incl. ${rupees(money.packagesSold)} of packages sold` : ""}
        </>
      }
      rows={linkRows(rows, link)}
      loading={loading}
      error={error || (!loading && Boolean(data) && !money)}
      // The Bookings report, not Sales: it is the one that totals booked value
      // off the same bookings, so the card and the page it opens agree.
      href="/reports/bookings"
    />
  );
}

/** The same split as Revenue, in bookings instead of rupees. */
export function BookingBreakdownCard({
  data,
  loading,
  error,
  rangeLabel,
  link,
}: {
  data?: HomeBookingSummary;
  loading: boolean;
  error: boolean;
  rangeLabel: string;
  link?: BookingsLink;
}) {
  const mode = useThemeStore((s) => s.mode);
  const counts = data?.counts;
  const total = counts?.total ?? 0;
  const share = (v: number) => (total > 0 ? v / total : 0);

  const rows: BreakdownRow[] = counts
    ? [
        { key: "completed", label: "Completed", value: count(counts.completed), color: statusColor("success", mode), share: share(counts.completed) },
        {
          key: "processing",
          label: "Processing",
          value: count(counts.processing),
          color: statusColor("active", mode),
          share: share(counts.processing),
          sub: "A hero is assigned or the work is under way",
        },
        {
          key: "pending",
          label: "Pending",
          value: count(counts.pending),
          color: statusColor("pending", mode),
          share: share(counts.pending),
          sub: "No hero yet, on hold, or waiting for payment",
        },
        { key: "cancelled", label: "Cancelled", value: count(counts.cancelled), color: statusColor("danger", mode), share: share(counts.cancelled) },
      ]
    : [];

  return (
    <BreakdownCard
      title="Bookings"
      icon={<CalendarOutlined />}
      color={palette(mode).info}
      value={count(total)}
      caption={
        <>
          Made {rangeLabel}
          {counts && counts.packages > 0 ? ` · plus ${count(counts.packages)} packages sold` : ""}
        </>
      }
      rows={linkRows(rows, link)}
      loading={loading}
      error={error}
      href={link ? link() : "/bookings"}
    />
  );
}

/**
 * The work due on the chosen dates: bookings by their service date, not by the
 * day they were made as on the two cards beside it. How many, what they are
 * worth, and how many are done, cancelled or still waiting. The rupees appear
 * only for someone who may see revenue.
 */
export function ScheduledWorkCard({
  data,
  loading,
  error,
  rangeLabel,
  link,
}: {
  data?: HomeScheduledSummary;
  loading: boolean;
  error: boolean;
  rangeLabel: string;
  link?: BookingsLink;
}) {
  const mode = useThemeStore((s) => s.mode);
  const counts = data?.counts;
  const money = data?.money ?? null;
  const total = counts?.total ?? 0;
  const share = (v: number) => (total > 0 ? v / total : 0);
  const worth = (bucket: "completed" | "processing" | "pending" | "cancelled") =>
    money ? { exact: rupeesExact(money[bucket]) } : {};

  const rows: BreakdownRow[] = counts
    ? [
        {
          key: "completed",
          label: "Completed",
          value: count(counts.completed),
          ...worth("completed"),
          color: statusColor("success", mode),
          share: share(counts.completed),
        },
        {
          key: "processing",
          label: "In progress",
          value: count(counts.processing),
          ...worth("processing"),
          color: statusColor("active", mode),
          share: share(counts.processing),
          sub: "A hero is assigned or the work is under way",
        },
        {
          key: "pending",
          label: "Pending",
          value: count(counts.pending),
          ...worth("pending"),
          color: statusColor("pending", mode),
          share: share(counts.pending),
          sub: "No hero yet, on hold, or waiting for payment",
        },
        {
          key: "cancelled",
          label: "Cancelled",
          value: count(counts.cancelled),
          ...worth("cancelled"),
          color: statusColor("danger", mode),
          share: share(counts.cancelled),
        },
      ]
    : [];

  return (
    <BreakdownCard
      title="Scheduled work"
      icon={<ScheduleOutlined />}
      color={palette(mode).warning}
      value={count(total)}
      exact={money ? `${rupeesExact(money.total)} worth` : undefined}
      caption={
        <>
          Service date {rangeLabel}
          {data && data.packageVisits > 0 ? ` · plus ${count(data.packageVisits)} package visits` : ""}
        </>
      }
      rows={linkRows(rows, link)}
      loading={loading}
      error={error}
      href={link ? link() : "/bookings"}
    />
  );
}

/**
 * Heroes on the chosen dates, counted the way Hero Attendance counts them —
 * the same records, day rules and shift lengths — so the two never disagree.
 * One day is people; a longer range is hero-days, every hero for every day.
 * The parts add up: active + absent = total, and on a job + not on a job +
 * half day = active.
 */
export function HeroCard({
  data,
  loading,
  error,
  rangeLabel,
}: {
  data?: HomeHeroSummary;
  loading: boolean;
  error: boolean;
  rangeLabel: string;
}) {
  const mode = useThemeStore((s) => s.mode);
  const total = data?.heroDays ?? 0;
  const multiDay = (data?.days ?? 1) > 1;
  const share = (v: number) => (total > 0 ? v / total : 0);

  const rows: BreakdownRow[] = data
    ? [
        {
          key: "active",
          label: "Active",
          value: count(data.active),
          color: statusColor("success", mode),
          share: share(data.active),
          sub: `Punched in · ${count(data.fullDays)} full${
            data.belowHalfDay > 0 ? ` · ${count(data.belowHalfDay)} under the half-day mark` : ""
          }${multiDay ? ` · ${count(data.uniqueActive)} heroes` : ""}`,
        },
        {
          key: "on-job",
          label: "On a job",
          value: count(data.onJob),
          color: statusColor("active", mode),
          share: share(data.onJob),
          sub: "Did at least one booking or task",
        },
        { key: "free", label: "Not on a job", value: count(data.notOnJob), color: statusColor("muted", mode), share: share(data.notOnJob) },
        {
          key: "half-day",
          label: "Half day",
          value: count(data.halfDay),
          color: statusColor("pending", mode),
          share: share(data.halfDay),
          sub: "As on Hero Attendance",
        },
        {
          key: "absent",
          label: "Absent",
          value: count(data.absent),
          color: statusColor("danger", mode),
          share: share(data.absent),
          sub: "Did not punch in",
        },
      ]
    : [];

  return (
    <BreakdownCard
      title="Heroes"
      icon={<ThunderboltOutlined />}
      color={palette(mode).success}
      value={count(total)}
      caption={
        data && multiDay
          ? `${count(data.heroes)} heroes × ${data.days} days, ${rangeLabel}`
          : `Heroes who can work · ${rangeLabel}`
      }
      rows={rows}
      loading={loading}
      error={error}
      href="/hra/leaves"
    />
  );
}
