import React, { useState } from "react";
import { Key, Eye, EyeOff, Sparkles, ShieldCheck, ArrowUpRight } from "lucide-react";

interface OnboardingProps {
  onSave: (keys: { groq: string; gemini: string; mistral: string }) => void;
  hasKeys: {
    groq: boolean;
    gemini: boolean;
    mistral: boolean;
  };
}

export function Onboarding({ onSave, hasKeys }: OnboardingProps) {
  const [groq, setGroq] = useState("");
  const [gemini, setGemini] = useState("");
  const [mistral, setMistral] = useState("");

  const [showGroq, setShowGroq] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [showMistral, setShowMistral] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groq && !gemini && !mistral) {
      alert("Please provide at least one API key to start.");
      return;
    }
    onSave({ groq, gemini, mistral });
  };

  const getStatusText = (exists: boolean) => {
    return exists ? (
      <span style={{ color: "var(--success-color)", fontSize: "10px", display: "flex", alignItems: "center", gap: "2px" }}>
        <ShieldCheck size={12} /> Configured
      </span>
    ) : (
      <span style={{ color: "#a1a1aa", fontSize: "10px" }}>Not Configured</span>
    );
  };

  return (
    <div className="onboarding-container">
      <div className="logo-header">
        <Sparkles size={28} color="#818cf8" />
        <h1>Relay</h1>
      </div>
      <p className="logo-subtitle">
        Intelligent multi-model coding assistant. Set up your free-tier API keys below to unlock unlimited uninterrupted coding sessions.
      </p>

      <form onSubmit={handleSubmit} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <h2 className="card-title">
          <Key size={16} /> API Key Settings
        </h2>

        <div className="form-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
            <label htmlFor="groq-key">Groq API Key</label>
            {getStatusText(hasKeys.groq)}
          </div>
          <div className="input-container">
            <input
              id="groq-key"
              type={showGroq ? "text" : "password"}
              className="input-field"
              placeholder={hasKeys.groq ? "••••••••••••••••••••" : "gsk_..."}
              value={groq}
              onChange={(e) => setGroq(e.target.value)}
            />
            <button
              type="button"
              className="control-btn"
              style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)" }}
              onClick={() => setShowGroq(!showGroq)}
            >
              {showGroq ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <a href="https://console.groq.com/" target="_blank" rel="noopener noreferrer" className="signup-link">
            Get free Groq key <ArrowUpRight size={10} style={{ display: "inline" }} />
          </a>
        </div>

        <div className="form-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
            <label htmlFor="gemini-key">Gemini API Key</label>
            {getStatusText(hasKeys.gemini)}
          </div>
          <div className="input-container">
            <input
              id="gemini-key"
              type={showGemini ? "text" : "password"}
              className="input-field"
              placeholder={hasKeys.gemini ? "••••••••••••••••••••" : "AIzaSy..."}
              value={gemini}
              onChange={(e) => setGemini(e.target.value)}
            />
            <button
              type="button"
              className="control-btn"
              style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)" }}
              onClick={() => setShowGemini(!showGemini)}
            >
              {showGemini ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="signup-link">
            Get free Gemini key <ArrowUpRight size={10} style={{ display: "inline" }} />
          </a>
        </div>

        <div className="form-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
            <label htmlFor="mistral-key">Mistral API Key</label>
            {getStatusText(hasKeys.mistral)}
          </div>
          <div className="input-container">
            <input
              id="mistral-key"
              type={showMistral ? "text" : "password"}
              className="input-field"
              placeholder={hasKeys.mistral ? "••••••••••••••••••••" : "Paste Mistral key..."}
              value={mistral}
              onChange={(e) => setMistral(e.target.value)}
            />
            <button
              type="button"
              className="control-btn"
              style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)" }}
              onClick={() => setShowMistral(!showMistral)}
            >
              {showMistral ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <a href="https://console.mistral.ai/" target="_blank" rel="noopener noreferrer" className="signup-link">
            Get free Mistral key <ArrowUpRight size={10} style={{ display: "inline" }} />
          </a>
        </div>

        <button type="submit" className="btn-primary">
          Save and Activate Relay
        </button>
      </form>

      <div className="glass-card" style={{ fontSize: "11px", color: "#a1a1aa", lineHeight: "1.4" }}>
        <strong>Security Notice:</strong> Your keys are stored locally inside VS Code's native SecretStorage API, meaning they are encrypted on disk and never sent to any third-party telemetry server.
      </div>
    </div>
  );
}
