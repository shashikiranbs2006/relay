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

export interface FileNode {
  path: string;
  fileName: string;
  language: string;
  size: number;
  lastModified: number;
}

export interface DiagnosticIssue {
  file: string;
  line: number;
  message: string;
  severity: string;
}

export interface ContextPacket {
  activeFile: {
    path: string;
    fileName: string;
    content: string;
    language: string;
    cursorLine: number;
    errorCount: number;
  } | null;
  diagnostics: DiagnosticIssue[];
  recentMessages: Message[];
  historySummary: string;
  userPrompt: string;
}

export interface SavedKeys {
  groq: string;
  gemini: string;
  mistral: string;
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
