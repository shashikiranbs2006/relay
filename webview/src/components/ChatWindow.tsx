import React, { useEffect, useRef } from "react";
import { Copy, PlusSquare, Sparkles, User } from "lucide-react";
import { Message } from "../hooks/useRelayState";

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  streamText: string;
  onInsertCode: (code: string) => void;
}

export function ChatWindow({ messages, isLoading, streamText, onInsertCode }: ChatWindowProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, streamText]);

  // Parse custom markdown for code blocks: ```lang ... ```
  const renderMessageContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const lines = part.slice(3, -3).trim().split("\n");
        let language = "code";
        let codeContent = lines.join("\n");

        // Try to identify language declaration on first line
        if (lines.length > 0 && lines[0].trim() && !lines[0].includes(" ") && !lines[0].includes("(") && !lines[0].includes("=")) {
          language = lines[0].trim();
          codeContent = lines.slice(1).join("\n");
        }

        return (
          <div key={idx} className="code-block-container">
            <div className="code-block-header">
              <span>{language.toUpperCase()}</span>
              <button
                type="button"
                className="insert-btn"
                onClick={() => onInsertCode(codeContent)}
                title="Insert code at active cursor"
              >
                <PlusSquare size={11} /> Insert at cursor
              </button>
            </div>
            <pre className="code-block-content">
              <code>{codeContent}</code>
            </pre>
          </div>
        );
      } else {
        // Plain text rendering
        return (
          <span key={idx} className="bubble-content">
            {part}
          </span>
        );
      }
    });
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div ref={containerRef} className="chat-window-wrapper">
      {messages.length === 0 && !streamText && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: "8px", opacity: 0.6, padding: "20px", textAlign: "center" }}>
          <Sparkles size={24} color="#818cf8" />
          <span style={{ fontSize: "12px", fontWeight: "600" }}>Start a Conversation</span>
          <span style={{ fontSize: "11px", color: "#a1a1aa" }}>Ask programming questions or request debugging assistance. Context from your active editor is included automatically!</span>
        </div>
      )}

      {messages.map((msg, index) => {
        const isUser = msg.role === "user";
        return (
          <div key={index} className={`chat-bubble ${isUser ? "user" : "assistant"}`}>
            {!isUser && msg.model && (
              <span style={{ fontSize: "8px", fontWeight: 700, opacity: 0.7, textTransform: "uppercase", marginBottom: "2px" }}>
                {msg.model.replace("-instant", "").replace("-versatile", "").replace("-latest", "")}
              </span>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {renderMessageContent(msg.content)}
            </div>
            <span className="bubble-meta">{formatTime(msg.timestamp)}</span>
          </div>
        );
      })}

      {isLoading && streamText && (
        <div className="chat-bubble assistant">
          <span style={{ fontSize: "8px", fontWeight: 700, opacity: 0.7, textTransform: "uppercase", marginBottom: "2px" }}>
            Streaming...
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {renderMessageContent(streamText)}
          </div>
        </div>
      )}

      {isLoading && !streamText && (
        <div className="chat-bubble assistant" style={{ opacity: 0.7 }}>
          <div className="loading-dots" style={{ padding: "4px 8px" }}>
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      )}
    </div>
  );
}
