import React, { useState, useEffect } from "react";
import {
  Files,
  Search,
  GitBranch,
  Play,
  Puzzle,
  MessageSquareCode,
  AlertTriangle,
  CheckCircle2,
  Zap,
  RotateCcw,
  Sparkles,
  Layers,
  Maximize2,
  Minimize2,
  Download,
  Info,
  ChevronRight,
  ShieldAlert
} from "lucide-react";
import { browserSimulator, SimulatorNotification } from "./browserSimulator";
import { MockEditorFile } from "./mockData";

interface VSCodeMockWorkbenchProps {
  children: React.ReactNode;
}

export function VSCodeMockWorkbench({ children }: VSCodeMockWorkbenchProps) {
  const [editorFile, setEditorFile] = useState<MockEditorFile>(browserSimulator.getEditorFile());
  const [notifications, setNotifications] = useState<SimulatorNotification[]>([]);
  const [viewMode, setViewMode] = useState<"workspace" | "sidebar-only">("workspace");
  const [highlightCode, setHighlightCode] = useState(false);
  const [showVsixModal, setShowVsixModal] = useState(false);

  useEffect(() => {
    const unsubEditor = browserSimulator.subscribeEditor((file) => {
      setEditorFile(file);
      // Trigger code highlight flash when file changes
      setHighlightCode(true);
      const timer = setTimeout(() => setHighlightCode(false), 2000);
      return () => clearTimeout(timer);
    });

    const unsubNotifs = browserSimulator.subscribeNotifications((notifs) => {
      setNotifications(notifs);
    });

    return () => {
      unsubEditor();
      unsubNotifs();
    };
  }, []);

  const lines = editorFile.content.split("\n");

  return (
    <div className="simulator-root">
      {/* Top Banner Toolbar */}
      <header className="simulator-top-toolbar">
        <div className="toolbar-left">
          <div className="relay-logo-pill">
            <MessageSquareCode size={16} className="text-indigo-400" />
            <span className="logo-text">Relay</span>
            <span className="badge-demo">Interactive Web Demo</span>
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className="action-btn action-btn-accent"
              onClick={() => browserSimulator.triggerRateLimitDemo()}
              title="Test Relay's auto-fallback when Gemini encounters an HTTP 429 rate limit"
            >
              <Zap size={14} />
              <span>Simulate 429 Rate Limit</span>
            </button>

            <button
              type="button"
              className="action-btn"
              onClick={() => browserSimulator.triggerQuotaDemo()}
              title="Test Relay's pre-emptive handoff when a model exceeds 80% daily quota"
            >
              <Layers size={14} />
              <span>Simulate 80% Quota Trigger</span>
            </button>

            <button
              type="button"
              className="action-btn"
              onClick={() => browserSimulator.resetDemo()}
              title="Reset state to initial test"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="toolbar-right">
          <button
            type="button"
            className="action-btn"
            onClick={() => setViewMode((m: any) => (m === "workspace" ? "sidebar-only" : "workspace"))}
            title="Toggle between full VS Code editor preview and compact sidebar"
          >
            {viewMode === "workspace" ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{viewMode === "workspace" ? "Sidebar Only" : "Full VS Code Frame"}</span>
          </button>

          <button
            type="button"
            className="action-btn action-btn-highlight"
            onClick={() => setShowVsixModal(true)}
          >
            <Download size={13} />
            <span>Install in VS Code</span>
          </button>
        </div>
      </header>

      {/* VS Code Window Container */}
      <div className={`vscode-frame ${viewMode === "sidebar-only" ? "sidebar-focused-frame" : ""}`}>
        {/* Title Bar */}
        <div className="vscode-titlebar">
          <div className="window-dots">
            <span className="dot dot-red"></span>
            <span className="dot dot-yellow"></span>
            <span className="dot dot-green"></span>
          </div>
          <div className="window-title">
            relay — src/auth/{editorFile.fileName} — Visual Studio Code (Live Simulator)
          </div>
        </div>

        {/* Workbench Body */}
        <div className="vscode-workbench-body">
          {viewMode === "workspace" && (
            /* Left Activity Bar */
            <aside className="vscode-activitybar">
              <div className="activity-top">
                <button type="button" className="activity-icon" title="Explorer">
                  <Files size={20} />
                </button>
                <button type="button" className="activity-icon" title="Search">
                  <Search size={20} />
                </button>
                <button type="button" className="activity-icon" title="Source Control">
                  <GitBranch size={20} />
                </button>
                <button type="button" className="activity-icon" title="Run and Debug">
                  <Play size={20} />
                </button>
                <button type="button" className="activity-icon" title="Extensions">
                  <Puzzle size={20} />
                </button>
                <button
                  type="button"
                  className="activity-icon activity-active"
                  title="Relay Assistant"
                >
                  <MessageSquareCode size={20} color="#818cf8" />
                  <span className="activity-badge-indicator"></span>
                </button>
              </div>
            </aside>
          )}

          {/* Relay Sidebar (Houses the actual App.tsx) */}
          <div className="vscode-sidebar-panel">{children}</div>

          {viewMode === "workspace" && (
            /* Simulated Center Editor */
            <main className="vscode-editor-panel">
              {/* Tab Bar */}
              <div className="editor-tabs-bar">
                <div className="editor-tab active-tab">
                  <span className="ts-icon">TS</span>
                  <span className="tab-name">{editorFile.fileName}</span>
                  {editorFile.errorCount > 0 ? (
                    <span className="tab-error-badge">{editorFile.errorCount}</span>
                  ) : (
                    <span className="tab-clean-badge">✓</span>
                  )}
                </div>
              </div>

              {/* Breadcrumbs */}
              <div className="editor-breadcrumbs">
                <span>relay</span>
                <ChevronRight size={12} />
                <span>src</span>
                <ChevronRight size={12} />
                <span>auth</span>
                <ChevronRight size={12} />
                <span className="breadcrumb-file">{editorFile.fileName}</span>
                <ChevronRight size={12} />
                <span>verifyAccessToken</span>
              </div>

              {/* Code Surface */}
              <div className={`editor-surface ${highlightCode ? "code-highlight-flash" : ""}`}>
                <div className="line-numbers">
                  {lines.map((_: any, i: number) => (
                    <div key={i} className="line-num">
                      {i + 1}
                    </div>
                  ))}
                </div>

                <pre className="code-content">
                  <code>
                    {lines.map((line: string, i: number) => {
                      const hasDiagnostic = editorFile.diagnostics.find((d: any) => d.line === i + 1);
                      return (
                        <div
                          key={i}
                          className={`code-line ${hasDiagnostic ? "line-with-error" : ""}`}
                        >
                          <span>{line || " "}</span>
                          {hasDiagnostic && (
                            <span
                              className="diagnostic-inline-tag"
                              title={hasDiagnostic.message}
                            >
                              <ShieldAlert size={12} /> {hasDiagnostic.message}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </code>
                </pre>
              </div>

              {/* Diagnostics Panel at bottom of editor */}
              <div className="editor-diagnostics-bar">
                <div className="diagnostics-summary">
                  {editorFile.errorCount > 0 ? (
                    <>
                      <AlertTriangle size={13} color="#f59e0b" />
                      <span>{editorFile.errorCount} active issues captured by Relay Workspace Indexer</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} color="#10b981" />
                      <span style={{ color: "#10b981" }}>All diagnostics resolved! Code verified.</span>
                    </>
                  )}
                </div>
                <div className="quick-help-hint">
                  Tip: Ask Relay to refactor this file or click &ldquo;Simulate 429&rdquo; above!
                </div>
              </div>
            </main>
          )}
        </div>

        {/* Status Bar */}
        <footer className="vscode-statusbar">
          <div className="status-left">
            <span className="status-item">
              <GitBranch size={11} /> main*
            </span>
            <span className="status-item">
              {editorFile.errorCount > 0 ? (
                <>
                  <AlertTriangle size={11} color="#f59e0b" /> {editorFile.errorCount}
                </>
              ) : (
                <>
                  <CheckCircle2 size={11} color="#10b981" /> 0
                </>
              )}
            </span>
            <span className="status-item status-relay">
              <Sparkles size={11} color="#818cf8" /> Relay: Multi-Model Active
            </span>
          </div>

          <div className="status-right">
            <span className="status-item">UTF-8</span>
            <span className="status-item">TypeScript</span>
          </div>
        </footer>
      </div>

      {/* Floating Notification Toasts */}
      <div className="simulator-toast-container">
        {notifications.map((n: any) => (
          <div key={n.id} className={`toast-card toast-${n.type}`}>
            <div className="toast-header">
              {n.type === "handoff" && <Zap size={14} color="#f59e0b" />}
              {n.type === "success" && <CheckCircle2 size={14} color="#10b981" />}
              {n.type === "info" && <Info size={14} color="#818cf8" />}
              {n.type === "warning" && <AlertTriangle size={14} color="#f59e0b" />}
              <span className="toast-title">{n.title}</span>
            </div>
            <div className="toast-message">{n.message}</div>
          </div>
        ))}
      </div>

      {/* VSIX Modal */}
      {showVsixModal && (
        <div className="modal-backdrop" onClick={() => setShowVsixModal(false)}>
          <div className="modal-card" onClick={(e: any) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <MessageSquareCode size={18} color="#818cf8" />
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Install Relay in VS Code</h3>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowVsixModal(false)}
              >
                &times;
              </button>
            </div>

            <div className="modal-body">
              <p style={{ color: "#d4d4d8", fontSize: "13px", lineHeight: 1.5, margin: "0 0 16px 0" }}>
                Relay is a full native VS Code extension. You can install it on your machine in 2 easy steps:
              </p>

              <div className="install-step">
                <div className="step-num">1</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "13px" }}>Package or Download the .VSIX</div>
                  <code className="step-code">npx @vscode/vsce package</code>
                </div>
              </div>

              <div className="install-step">
                <div className="step-num">2</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "13px" }}>Install in VS Code</div>
                  <code className="step-code">code --install-extension relay-0.1.0.vsix</code>
                  <div style={{ fontSize: "11px", color: "#a1a1aa", marginTop: "4px" }}>
                    Or drag and drop the .vsix into VS Code &gt; Extensions &gt; &ldquo;...&rdquo; &gt; &ldquo;Install from VSIX&rdquo;.
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="action-btn action-btn-accent"
                onClick={() => setShowVsixModal(false)}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
