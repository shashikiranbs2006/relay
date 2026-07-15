import React from "react";
import { Battery, BatteryLow, BatteryMedium, BatteryCharging, ShieldAlert } from "lucide-react";
import { CreditsState, ModelConfig } from "../hooks/useRelayState";

interface CreditMetersProps {
  priorityQueue: ModelConfig[];
  credits: CreditsState;
}

export function CreditMeters({ priorityQueue, credits }: CreditMetersProps) {
  const getBatteryInfo = (modelId: string, limitInfo?: { requestsUsed: number; dailyLimit: number | null }) => {
    if (!limitInfo) {
      return { pct: 100, text: "100%", gradient: "linear-gradient(90deg, #3b82f6, #60a5fa)", isUnlimited: true };
    }
    const { requestsUsed, dailyLimit } = limitInfo;
    if (dailyLimit === null) {
      return { pct: 100, text: "Active", gradient: "linear-gradient(90deg, #3b82f6, #06b6d4)", isUnlimited: true };
    }

    const pct = Math.max(0, Math.min(100, Math.round(((dailyLimit - requestsUsed) / dailyLimit) * 100)));
    
    let gradient = "linear-gradient(90deg, #10b981, #059669)"; // Green
    if (pct < 30) {
      gradient = "linear-gradient(90deg, #ef4444, #b91c1c)"; // Red
    } else if (pct < 60) {
      gradient = "linear-gradient(90deg, #f59e0b, #d97706)"; // Yellow/Orange
    }

    return { pct, text: `${pct}%`, gradient, isUnlimited: false, requestsUsed, dailyLimit };
  };

  const getBatteryIcon = (pct: number, isUnlimited: boolean) => {
    if (isUnlimited) return <BatteryCharging size={13} color="#60a5fa" />;
    if (pct < 30) return <BatteryLow size={13} color="#fca5a5" />;
    if (pct < 60) return <BatteryMedium size={13} color="#fde047" />;
    return <Battery size={13} color="#a7f3d0" />;
  };

  const enabledModels = priorityQueue.filter((m) => m.enabled);

  if (enabledModels.length === 0) {
    return (
      <div className="credit-meters-grid" style={{ gridTemplateColumns: "1fr" }}>
        <div className="battery-meter" style={{ flexDirection: "row", alignItems: "center", gap: "8px", borderColor: "var(--danger-color)" }}>
          <ShieldAlert size={16} color="var(--danger-color)" />
          <span style={{ fontSize: "11px", color: "#fca5a5" }}>No models enabled in priority queue.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="credit-meters-grid">
      {enabledModels.map((model) => {
        const info = getBatteryInfo(model.id, credits[model.id]);
        const shortName = model.id.replace("-instant", "").replace("-versatile", "").replace("-latest", "");

        return (
          <div key={model.id} className="battery-meter">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
              <span className="battery-name" title={model.id}>
                {shortName}
              </span>
              {getBatteryIcon(info.pct, info.isUnlimited)}
            </div>
            <div className="battery-bar-container">
              <div
                className="battery-bar-fill"
                style={{
                  width: `${info.pct}%`,
                  background: info.gradient
                }}
              />
              <span className="battery-level">{info.text}</span>
            </div>
            {!info.isUnlimited && info.dailyLimit && (
              <span style={{ fontSize: "8px", color: "#a1a1aa", alignSelf: "flex-end" }}>
                {info.requestsUsed}/{info.dailyLimit} reqs
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
