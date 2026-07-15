import React from "react";
import { ChevronUp, ChevronDown, ToggleLeft, ToggleRight, ListOrdered } from "lucide-react";
import { ModelConfig } from "../hooks/useRelayState";

interface PriorityQueueProps {
  priorityQueue: ModelConfig[];
  onToggle: (modelId: string, enabled: boolean) => void;
  onMove: (modelId: string, direction: "up" | "down") => void;
}

export function PriorityQueue({ priorityQueue, onToggle, onMove }: PriorityQueueProps) {
  // Sort models by priority (1 is highest/first)
  const sortedQueue = [...priorityQueue].sort((a, b) => a.priority - b.priority);

  return (
    <div className="priority-queue-panel">
      <div className="queue-header">
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <ListOrdered size={13} /> Model Priority Queue
        </span>
        <span style={{ fontSize: "10px", color: "#71717a" }}>Top model runs first</span>
      </div>

      <div className="queue-list">
        {sortedQueue.map((model, index) => {
          const shortName = model.id.replace("-instant", "").replace("-versatile", "").replace("-latest", "");
          const isFirst = index === 0;
          const isLast = index === sortedQueue.length - 1;

          return (
            <div key={model.id} className={`queue-item ${model.enabled ? "" : "disabled"}`}>
              <div className="queue-item-info">
                <span
                  style={{
                    fontSize: "8px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    padding: "1px 4px",
                    borderRadius: "3px",
                    background: getProviderColor(model.provider),
                    color: "#ffffff"
                  }}
                >
                  {model.provider}
                </span>
                <span className="queue-item-name" title={model.id}>
                  {shortName}
                </span>
              </div>

              <div className="queue-item-controls">
                <button
                  type="button"
                  className="control-btn"
                  onClick={() => onToggle(model.id, !model.enabled)}
                  title={model.enabled ? "Disable model" : "Enable model"}
                >
                  {model.enabled ? (
                    <ToggleRight size={16} color="var(--success-color)" />
                  ) : (
                    <ToggleLeft size={16} color="#71717a" />
                  )}
                </button>
                
                <button
                  type="button"
                  className="control-btn"
                  disabled={isFirst}
                  onClick={() => !isFirst && onMove(model.id, "up")}
                  style={{ opacity: isFirst ? 0.3 : 1 }}
                  title="Move priority up"
                >
                  <ChevronUp size={14} />
                </button>
                
                <button
                  type="button"
                  className="control-btn"
                  disabled={isLast}
                  onClick={() => !isLast && onMove(model.id, "down")}
                  style={{ opacity: isLast ? 0.3 : 1 }}
                  title="Move priority down"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getProviderColor(provider: string): string {
  switch (provider.toLowerCase()) {
    case "gemini":
      return "#1e3a8a"; // Deep Blue
    case "groq":
      return "#7c2d12"; // Deep Orange/Rust
    case "mistral":
      return "#4c1d95"; // Deep Purple
    default:
      return "#27272a";
  }
}
