"use client";

import { SLATE, palette } from "@/constants/brand";
import { useThemeStore } from "@/stores/theme-store";
import type { BookingChannel, HomeSources } from "../services/dashboard-service";
import { DashboardPanel, PanelEmpty, PanelError, PanelLoading } from "./dashboard-panel";

const INR = new Intl.NumberFormat("en-IN");

const LABELS: Record<BookingChannel, string> = {
  WEB: "Website",
  ANDROID: "Android app",
  IOS: "iOS app",
  APP_NOT_RECORDED: "App (old version)",
  DASHBOARD: "Dashboard (made by the office)",
  OFFLINE_SETTLEMENT: "Offline (settled by the office)",
  SUBSCRIPTION: "Subscription visits",
  SOURCE_NOT_RECORDED: "Source not recorded",
  OTHER: "Other",
};

/** Shown even at zero, so it is plain that the three platforms are counted. */
const ALWAYS_SHOWN = new Set<BookingChannel>(["WEB", "ANDROID", "IOS"]);

/**
 * Where the bookings in the chosen dates came from.
 *
 * One set of sources, old system or new: an old-system booking counts under
 * Website or Dashboard exactly as a new one would. An app booking from a build
 * that did not send X-Client-Platform is "platform not recorded" rather than
 * spread across web, Android and iOS by guesswork.
 *
 * This card counts EVERY booking made in the range, subscription visits
 * included. The other Home cards leave visits out because they count
 * operational jobs; this one is asking a different question and its total is
 * higher for that reason, not by mistake.
 */
export function SourcesPanel({
  data,
  loading,
  error,
  onRetry,
  rangeLabel,
}: {
  data?: HomeSources;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  rangeLabel: string;
}) {
  const mode = useThemeStore((s) => s.mode);
  const p = palette(mode);
  const colors: Record<BookingChannel, string> = {
    WEB: p.info,
    ANDROID: p.success,
    IOS: p.primary,
    APP_NOT_RECORDED: SLATE[300],
    DASHBOARD: p.warning,
    SUBSCRIPTION: SLATE[500],
    OFFLINE_SETTLEMENT: p.warning,
    SOURCE_NOT_RECORDED: SLATE[400],
    OTHER: SLATE[300],
  };
  const rows = (data?.channels ?? []).filter((row) => ALWAYS_SHOWN.has(row.channel) || row.count > 0);
  const total = data?.total ?? 0;
  const appNotRecorded = rows.some((row) => row.channel === "APP_NOT_RECORDED");

  return (
    <DashboardPanel title="Bookings by source" subtitle={`Bookings made ${rangeLabel}`}>
      {error ? (
        <PanelError onRetry={onRetry} />
      ) : loading || !data ? (
        <PanelLoading rows={6} />
      ) : total === 0 ? (
        <PanelEmpty>No bookings were made in these dates.</PanelEmpty>
      ) : (
        <>
          <div className="jf-big-number">{INR.format(total)}</div>
          <div className="jf-big-caption">bookings</div>
          <div className="jf-pipeline" style={{ marginTop: 18 }}>
            {rows.map((row) => (
              <div key={row.channel} className="jf-pipeline-row">
                <span className="jf-pipeline-label">
                  <i className="jf-dot" style={{ "--dot-color": colors[row.channel] ?? SLATE[300] } as React.CSSProperties} />
                  {LABELS[row.channel] ?? LABELS.OTHER}
                </span>
                <span className="jf-pipeline-value">{INR.format(row.count)}</span>
                <div className="jf-pipeline-track">
                  <div
                    className="jf-pipeline-fill"
                    style={
                      {
                        width: `${total > 0 ? (row.count / total) * 100 : 0}%`,
                        "--bar-color": colors[row.channel],
                      } as React.CSSProperties
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="jf-breakdown-sub" style={{ marginTop: 16 }}>
            Old-system bookings are counted with new ones: its website under Website, its office
            under Dashboard.
            {appNotRecorded
              ? " “App (old version)” is a booking from an app version older than 14 Sep, before the app said whether it was Android, iOS or the website. It goes away as customers update."
              : null}
          </div>
        </>
      )}
    </DashboardPanel>
  );
}
