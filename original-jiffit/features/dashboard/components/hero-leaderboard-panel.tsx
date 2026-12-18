"use client";

import { Progress, Tooltip } from "antd";
import { TrophyOutlined } from "@ant-design/icons";
import type { LeaderboardHero } from "../services/dashboard-service";
import { DashboardPanel, PanelEmpty, PanelError, PanelLoading } from "./dashboard-panel";

const INR = new Intl.NumberFormat("en-IN");
const rupees = (n: number) => `₹${INR.format(Math.round(n))}`;
const plural = (n: number, word: string) => `${INR.format(n)} ${word}${n === 1 ? "" : "s"}`;

/**
 * Each hero on their own: the work they finished against their daily target,
 * and the incentive they were paid.
 *
 * Achieved is the hero's share of each job - split evenly across the lead and
 * helpers, the way the tier bonuses are decided - so the bar is the progress
 * the bonus was paid on. Incentive is what was credited to their wallet in
 * these dates: tier bonuses and every incentive rule.
 */
export function HeroLeaderboardPanel({
  heroes,
  loading,
  error,
  onRetry,
  rangeLabel,
}: {
  heroes: LeaderboardHero[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  rangeLabel: string;
}) {
  const totalIncentive = heroes.reduce((sum, h) => sum + h.incentive, 0);
  return (
    <DashboardPanel
      title="Hero leaderboard"
      subtitle={`Target achieved and incentive earned ${rangeLabel}${heroes.length ? ` · ${rupees(totalIncentive)} incentive to the top ${heroes.length}` : ""}`}
      flush
    >
      {error ? (
        <PanelError onRetry={onRetry} />
      ) : loading ? (
        <div style={{ padding: "0 20px" }}>
          <PanelLoading rows={6} />
        </div>
      ) : heroes.length === 0 ? (
        <PanelEmpty>
          <div>
            <TrophyOutlined style={{ fontSize: 22, marginBottom: 6 }} />
            <div>No completed work in these dates yet.</div>
          </div>
        </PanelEmpty>
      ) : (
        <>
          <div className="jf-list">
            {heroes.map((h, index) => (
              <div key={h.hero.id} className="jf-list-row" style={{ alignItems: "center" }}>
                <span className="jf-time-chip">#{index + 1}</span>
                <div className="jf-list-main" style={{ minWidth: 0 }}>
                  <div className="jf-list-title">
                    {h.hero.name ?? `Hero #${h.hero.id}`}
                    {h.hero.hub ? <span className="jf-list-muted"> · {h.hero.hub}</span> : null}
                  </div>
                  <div className="jf-list-sub">{workLine(h)}</div>
                </div>
                <TargetCell h={h} />
                <div style={{ width: 120, textAlign: "right", flex: "none" }}>
                  <div className="jf-list-amount" style={{ color: h.incentive > 0 ? "var(--jf-success)" : undefined }}>
                    {rupees(h.incentive)}
                  </div>
                  <div className="jf-list-sub">
                    incentive
                    {h.penalty > 0 ? (
                      <Tooltip title="Penalties in these dates">
                        <span style={{ color: "var(--jf-danger)" }}> · −{rupees(h.penalty)}</span>
                      </Tooltip>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="jf-list-footer">
            Ranked by work finished in these dates, whenever it was booked. A team job counts for its lead and each
            helper in equal shares, as the incentive tiers do. Incentive is what was credited to the hero&apos;s wallet:
            target bonuses and every incentive rule.
          </div>
        </>
      )}
    </DashboardPanel>
  );
}

function workLine(h: LeaderboardHero) {
  const parts = [];
  if (h.jobs > 0) parts.push(plural(h.jobs, "job"));
  if (h.helped > 0) parts.push(`helped on ${plural(h.helped, "job")}`);
  if (h.daysWorked > 1) parts.push(`on ${plural(h.daysWorked, "day")}`);
  return parts.join(" · ") || "—";
}

/**
 * One day: a bar towards the next tier, with the tiers reached. Several days:
 * the total, and on how many of them the first tier was reached.
 */
function TargetCell({ h }: { h: LeaderboardHero }) {
  const tiers = h.target?.tiers ?? [];
  const top = tiers[tiers.length - 1];
  const tierText = tiers.map((t) => `${t.label ?? "Tier"}: ${rupees(t.target)} → ${rupees(t.bonus)} bonus`).join("\n");
  const head = (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}>
      <span style={{ fontWeight: 600, color: "var(--jf-text)" }}>{rupees(h.achieved)}</span>
      <span style={{ color: "var(--jf-text-secondary)" }}>
        {!h.target
          ? "no target set"
          : h.tiersReached === null
            ? `target hit ${INR.format(h.daysTargetHit)} of ${plural(h.daysWorked, "day")}`
            : h.nextTier
              ? `of ${rupees(h.nextTier.target)}`
              : "all targets hit"}
      </span>
    </div>
  );
  let bar = null;
  if (h.target && h.tiersReached !== null && top) {
    const goal = h.nextTier?.target ?? top.target;
    const percent = Math.min(100, Math.round((h.achieved / goal) * 100));
    bar = (
      <Progress
        percent={percent}
        showInfo={false}
        size="small"
        strokeColor={h.nextTier ? "var(--jf-primary)" : "var(--jf-success)"}
        style={{ margin: "2px 0 0" }}
      />
    );
  }
  const foot =
    h.target && h.tiersReached !== null && tiers.length > 0 ? (
      <div style={{ fontSize: 12, color: "var(--jf-text-secondary)" }}>
        {h.tiersReached} of {tiers.length} {tiers.length === 1 ? "target" : "targets"} reached
        {h.nextTier ? ` · ${rupees(h.nextTier.target - h.achieved)} to next` : ""}
      </div>
    ) : null;
  return (
    <Tooltip
      title={h.target ? <span style={{ whiteSpace: "pre-line" }}>{`${h.target.plan} (${h.target.source === "HUB" ? "hub" : "state"} plan)\n${tierText}`}</span> : "No incentive plan for this hero's hub or state."}
    >
      <div style={{ width: 240, flex: "none", marginRight: 24 }}>
        {head}
        {bar}
        {foot}
      </div>
    </Tooltip>
  );
}
