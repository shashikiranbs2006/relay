import { RelayState } from "../hooks/useRelayState";

export interface MockEditorFile {
  fileName: string;
  path: string;
  content: string;
  errorCount: number;
  diagnostics: Array<{ line: number; message: string; severity: "error" | "warning" }>;
}

export const initialMockEditorFile: MockEditorFile = {
  fileName: "jwt.ts",
  path: "src/auth/jwt.ts",
  errorCount: 2,
  diagnostics: [
    { line: 9, message: "Security warning: Insecure default secret fallback in production.", severity: "warning" },
    { line: 10, message: "Type validation: Expiration timestamp (exp) not checked before returning payload.", severity: "error" }
  ],
  content: `import jwt from "jsonwebtoken";

export interface UserPayload {
  userId: string;
  role: "admin" | "developer" | "viewer";
}

// ⚠️ Warning: Missing expiration check and insecure secret fallback
export function verifyAccessToken(token: string): UserPayload {
  const secret = process.env.JWT_SECRET || "default_insecure_secret";
  const decoded = jwt.verify(token, secret);
  return decoded as UserPayload;
}

export function generateToken(payload: UserPayload): string {
  const secret = process.env.JWT_SECRET || "default_insecure_secret";
  return jwt.sign(payload, secret, { expiresIn: "1h" });
}
`
};

export const fixedCodeSnippet = `export function verifyAccessToken(token: string): UserPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is missing");
  }
  
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
  }) as jwt.JwtPayload & UserPayload;

  if (!decoded.exp || Date.now() >= decoded.exp * 1000) {
    throw new Error("Token has expired");
  }

  return {
    userId: decoded.userId,
    role: decoded.role,
  };
}`;

export const initialMockRelayState: RelayState = {
  hasKeys: {
    gemini: true,
    groq: true,
    mistral: true
  },
  priorityQueue: [
    { id: "gemini-2.5-flash", provider: "gemini", enabled: true, priority: 1 },
    { id: "llama-3.3-70b", provider: "groq", enabled: true, priority: 2 },
    { id: "mistral-small-latest", provider: "mistral", enabled: true, priority: 3 },
    { id: "llama-3.1-8b-instant", provider: "groq", enabled: true, priority: 4 }
  ],
  credits: {
    "gemini-2.5-flash": { requestsUsed: 182, dailyLimit: 250 }, // ~72% used
    "gemini-2.5-flash-lite": { requestsUsed: 45, dailyLimit: 1000 },
    "llama-3.3-70b": { requestsUsed: 2160, dailyLimit: 14400 }, // ~15% used
    "llama-3.1-8b-instant": { requestsUsed: 890, dailyLimit: 14400 },
    "mistral-small-latest": { requestsUsed: 120, dailyLimit: null }
  },
  chatHistory: {
    sessionDate: new Date().toLocaleDateString(),
    summary: "Refactored auth token validation and analyzed JWT structure.",
    messages: [
      {
        role: "user",
        content: "What errors are in the active file src/auth/jwt.ts?",
        timestamp: Date.now() - 3600000
      },
      {
        role: "assistant",
        content: "I inspected your active file **src/auth/jwt.ts** and detected **2 workspace diagnostics**:\n\n1. **Insecure secret fallback** on line 9 (`\"default_insecure_secret\"`).\n2. **Missing expiration validation** on the decoded JWT before casting to `UserPayload`.\n\nWould you like me to rewrite `verifyAccessToken` with cryptographic guards and expiration verification?",
        timestamp: Date.now() - 3550000,
        model: "gemini-2.5-flash"
      }
    ]
  },
  activeFile: {
    path: "src/auth/jwt.ts",
    fileName: "jwt.ts",
    errorCount: 2
  },
  activeModel: "gemini-2.5-flash"
};
