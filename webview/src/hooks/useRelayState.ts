import { useState, useEffect, useCallback } from "react";
import { useVSCode } from "./useVSCode";

export interface ModelConfig {
  id: string;
  provider: string;
  enabled: boolean;
  priority: number;
}

export interface CreditLimit {
  requestsUsed: number;
  dailyLimit: number | null;
}

export interface CreditsState {
  [modelId: string]: CreditLimit;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  model?: string;
}

export interface ChatHistory {
  sessionDate: string;
  summary: string;
  messages: Message[];
}

export interface ActiveFileState {
  path: string;
  fileName: string;
  errorCount: number;
}

export interface RelayState {
  hasKeys: {
    groq: boolean;
    gemini: boolean;
    mistral: boolean;
  };
  priorityQueue: ModelConfig[];
  credits: CreditsState;
  chatHistory: ChatHistory;
  activeFile: ActiveFileState | null;
  activeModel: string;
}

const initialRelayState: RelayState = {
  hasKeys: { groq: false, gemini: false, mistral: false },
  priorityQueue: [],
  credits: {},
  chatHistory: { sessionDate: "", summary: "", messages: [] },
  activeFile: null,
  activeModel: ""
};

export function useRelayState() {
  const vscode = useVSCode();
  const [state, setState] = useState<RelayState>(initialRelayState);
  const [isLoading, setIsLoading] = useState(false);
  const [streamText, setStreamText] = useState("");

  useEffect(() => {
    // Request initial state on mount
    vscode.postMessage({ type: "request-state" });

    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      switch (message.type) {
        case "state-update":
          setState(message.payload);
          break;
        case "stream-start":
          setIsLoading(true);
          setStreamText("");
          break;
        case "stream-token":
          setIsLoading(true);
          setStreamText((prev: string) => prev + message.payload.token);
          break;
        case "stream-end":
          setIsLoading(false);
          setStreamText("");
          break;
        case "stream-error":
          setIsLoading(false);
          setStreamText("");
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [vscode]);

  const saveKeys = useCallback((keys: { groq: string; gemini: string; mistral: string }) => {
    vscode.postMessage({ type: "save-keys", payload: keys });
  }, [vscode]);

  const sendPrompt = useCallback((prompt: string) => {
    vscode.postMessage({ type: "send-prompt", payload: prompt });
  }, [vscode]);

  const insertCode = useCallback((code: string) => {
    vscode.postMessage({ type: "insert-code", payload: code });
  }, [vscode]);

  const toggleModel = useCallback((modelId: string, enabled: boolean) => {
    vscode.postMessage({ type: "toggle-model", payload: { modelId, enabled } });
  }, [vscode]);

  const moveModel = useCallback((modelId: string, direction: "up" | "down") => {
    vscode.postMessage({ type: "move-model", payload: { modelId, direction } });
  }, [vscode]);

  const clearChat = useCallback(() => {
    vscode.postMessage({ type: "clear-chat" });
  }, [vscode]);

  return {
    state,
    isLoading,
    streamText,
    saveKeys,
    sendPrompt,
    insertCode,
    toggleModel,
    moveModel,
    clearChat
  };
}
