import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles } from "lucide-react";
import { ContextPill } from "./ContextPill";
import { ActiveFileState } from "../hooks/useRelayState";

interface PromptInputProps {
  activeFile: ActiveFileState | null;
  isLoading: boolean;
  onSend: (prompt: string) => void;
}

export function PromptInput({ activeFile, isLoading, onSend }: PromptInputProps) {
  const [prompt, setPrompt] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto resize textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [prompt]);

  const handleSubmit = () => {
    if (!prompt.trim() || isLoading) return;
    onSend(prompt.trim());
    setPrompt("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="prompt-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <ContextPill activeFile={activeFile} />
      </div>
      
      <div className="input-row">
        <textarea
          ref={textareaRef}
          className="prompt-textarea"
          placeholder="Ask Relay about your code..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={isLoading}
        />
        <button
          type="button"
          className="send-btn"
          onClick={handleSubmit}
          disabled={!prompt.trim() || isLoading}
          title="Send query"
        >
          {isLoading ? (
            <div className="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          ) : (
            <Send size={15} />
          )}
        </button>
      </div>
    </div>
  );
}
