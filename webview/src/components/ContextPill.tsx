import React from "react";
import { FileCode, AlertCircle, HelpCircle } from "lucide-react";
import { ActiveFileState } from "../hooks/useRelayState";

interface ContextPillProps {
  activeFile: ActiveFileState | null;
}

export function ContextPill({ activeFile }: ContextPillProps) {
  if (!activeFile) {
    return (
      <div className="context-pill-container">
        <span className="context-pill" style={{ opacity: 0.6 }}>
          <HelpCircle size={11} /> No active editor
        </span>
      </div>
    );
  }

  return (
    <div className="context-pill-container">
      <span className="context-pill" title={activeFile.path}>
        <FileCode size={11} color="#60a5fa" />
        {activeFile.fileName}
      </span>
      {activeFile.errorCount > 0 && (
        <span className="error-pill" title={`${activeFile.errorCount} syntax errors in file`}>
          <AlertCircle size={10} />
          {activeFile.errorCount} {activeFile.errorCount === 1 ? "error" : "errors"}
        </span>
      )}
    </div>
  );
}
