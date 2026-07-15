import React, { useState } from "react";
import { Settings, Trash2, MessageSquareCode } from "lucide-react";
import { useRelayState } from "./hooks/useRelayState";
import { Onboarding } from "./components/Onboarding";
import { CreditMeters } from "./components/CreditMeters";
import { PriorityQueue } from "./components/PriorityQueue";
import { ChatWindow } from "./components/ChatWindow";
import { PromptInput } from "./components/PromptInput";

export default function App() {
  const {
    state,
    isLoading,
    streamText,
    saveKeys,
    sendPrompt,
    insertCode,
    toggleModel,
    moveModel,
    clearChat
  } = useRelayState();

  const [forceSettings, setForceSettings] = useState(false);

  // Check if at least one key is configured
  const hasAtLeastOneKey = state.hasKeys.groq || state.hasKeys.gemini || state.hasKeys.mistral;

  // Onboarding is shown if no keys exist, or if user explicitly clicked the Settings gear.
  const showOnboarding = !hasAtLeastOneKey || forceSettings;

  const handleSaveKeys = (keys: { groq: string; gemini: string; mistral: string }) => {
    saveKeys(keys);
    setForceSettings(false);
  };

  if (showOnboarding) {
    return (
      <div style={{ position: "relative", height: "100vh" }}>
        {hasAtLeastOneKey && (
          <button
            type="button"
            className="btn-primary"
            style={{
              position: "absolute",
              top: "14px",
              right: "14px",
              width: "auto",
              padding: "4px 8px",
              margin: 0,
              fontSize: "11px",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid var(--card-border)",
              color: "#ffffff"
            }}
            onClick={() => setForceSettings(false)}
          >
            Back to Chat
          </button>
        )}
        <Onboarding onSave={handleSaveKeys} hasKeys={state.hasKeys} />
      </div>
    );
  }

  const activeModelShortName = state.activeModel
    ? state.activeModel.replace("-instant", "").replace("-versatile", "").replace("-latest", "")
    : "None";

  return (
    <div className="dashboard-container">
      {/* Header Panel */}
      <div className="dashboard-header">
        <div className="dashboard-title-row">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <MessageSquareCode size={16} color="#818cf8" />
            <span style={{ fontWeight: 700, fontSize: "14px" }}>Relay</span>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="settings-btn"
              onClick={clearChat}
              title="Clear chat history"
            >
              <Trash2 size={14} />
            </button>
            <button
              type="button"
              className="settings-btn"
              onClick={() => setForceSettings(true)}
              title="Configure API Keys"
            >
              <Settings size={14} />
            </button>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "#a1a1aa" }}>Active Model:</span>
          <div className="active-badge">
            <span className="dot"></span>
            {activeModelShortName}
          </div>
        </div>
      </div>

      {/* Credit Quotas Bar */}
      <CreditMeters priorityQueue={state.priorityQueue} credits={state.credits} />

      {/* Priority Queue Order List */}
      <PriorityQueue
        priorityQueue={state.priorityQueue}
        onToggle={toggleModel}
        onMove={moveModel}
      />

      {/* Main Chat Streams */}
      <ChatWindow
        messages={state.chatHistory.messages}
        isLoading={isLoading}
        streamText={streamText}
        onInsertCode={insertCode}
      />

      {/* Context Pill & Textarea */}
      <PromptInput
        activeFile={state.activeFile}
        isLoading={isLoading}
        onSend={sendPrompt}
      />
    </div>
  );
}
