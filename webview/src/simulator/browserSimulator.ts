import { RelayState, Message } from "../hooks/useRelayState";
import { initialMockRelayState, initialMockEditorFile, MockEditorFile, fixedCodeSnippet } from "./mockData";

export type SimulatorNotification = {
  id: string;
  type: "info" | "warning" | "success" | "handoff";
  title: string;
  message: string;
  timestamp: number;
};

class BrowserSimulator {
  private state: RelayState = JSON.parse(JSON.stringify(initialMockRelayState));
  private editorFile: MockEditorFile = JSON.parse(JSON.stringify(initialMockEditorFile));
  private editorListeners: Array<(file: MockEditorFile) => void> = [];
  private notificationListeners: Array<(notifications: SimulatorNotification[]) => void> = [];
  private notifications: SimulatorNotification[] = [];
  private isSimulatingRateLimit = false;

  constructor() {
    // Check if we have saved browser keys in localStorage
    try {
      const savedKeys = localStorage.getItem("relay_demo_keys");
      if (savedKeys) {
        const parsed = JSON.parse(savedKeys);
        this.state.hasKeys = {
          gemini: !!parsed.gemini || true,
          groq: !!parsed.groq || true,
          mistral: !!parsed.mistral || true
        };
      }
    } catch {
      // Ignore
    }
  }

  public subscribeEditor(listener: (file: MockEditorFile) => void) {
    this.editorListeners.push(listener);
    listener(this.editorFile);
    return () => {
      this.editorListeners = this.editorListeners.filter((l) => l !== listener);
    };
  }

  public subscribeNotifications(listener: (notifications: SimulatorNotification[]) => void) {
    this.notificationListeners.push(listener);
    listener(this.notifications);
    return () => {
      this.notificationListeners = this.notificationListeners.filter((l) => l !== listener);
    };
  }

  private notifyEditor() {
    this.editorListeners.forEach((l) => l({ ...this.editorFile }));
  }

  private addNotification(type: SimulatorNotification["type"], title: string, message: string) {
    const notif: SimulatorNotification = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      title,
      message,
      timestamp: Date.now()
    };
    this.notifications = [notif, ...this.notifications.slice(0, 4)];
    this.notificationListeners.forEach((l) => l([...this.notifications]));

    // Auto clear after 8 seconds
    setTimeout(() => {
      this.notifications = this.notifications.filter((n) => n.id !== notif.id);
      this.notificationListeners.forEach((l) => l([...this.notifications]));
    }, 8000);
  }

  public getEditorFile(): MockEditorFile {
    return this.editorFile;
  }

  public getState(): RelayState {
    return this.state;
  }

  private emitToWindow(type: string, payload?: any) {
    window.postMessage({ type, payload }, "*");
  }

  public async handleMessage(data: any) {
    if (!data || !data.type) return;

    switch (data.type) {
      case "request-state": {
        this.emitToWindow("state-update", { ...this.state });
        break;
      }

      case "save-keys": {
        try {
          localStorage.setItem("relay_demo_keys", JSON.stringify(data.payload));
        } catch {
          // ignore
        }
        this.state.hasKeys = {
          gemini: !!data.payload.gemini || true,
          groq: !!data.payload.groq || true,
          mistral: !!data.payload.mistral || true
        };
        this.addNotification("success", "Keys Configured", "Simulated API keys updated successfully.");
        this.emitToWindow("state-update", { ...this.state });
        break;
      }

      case "send-prompt": {
        const promptText = data.payload;
        if (this.isSimulatingRateLimit) {
          this.isSimulatingRateLimit = false;
          await this.executeRateLimitFailover(promptText);
        } else {
          await this.executeNormalPrompt(promptText);
        }
        break;
      }

      case "insert-code": {
        const newCode = data.payload;
        this.editorFile.content = newCode;
        this.editorFile.errorCount = 0;
        this.editorFile.diagnostics = [];
        this.state.activeFile = {
          path: this.editorFile.path,
          fileName: this.editorFile.fileName,
          errorCount: 0
        };
        this.notifyEditor();
        this.addNotification(
          "success",
          "Code Inserted",
          `Inserted generated code into ${this.editorFile.fileName}. Errors resolved: 0 errors remaining.`
        );
        this.emitToWindow("state-update", { ...this.state });
        break;
      }

      case "toggle-model": {
        const { modelId, enabled } = data.payload;
        this.state.priorityQueue = this.state.priorityQueue.map((m) =>
          m.id === modelId ? { ...m, enabled } : m
        );
        this.recalculateActiveModel();
        this.emitToWindow("state-update", { ...this.state });
        break;
      }

      case "move-model": {
        const { modelId, direction } = data.payload;
        const index = this.state.priorityQueue.findIndex((m) => m.id === modelId);
        if (index === -1) break;

        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex >= 0 && targetIndex < this.state.priorityQueue.length) {
          const queue = [...this.state.priorityQueue];
          const temp = queue[index];
          queue[index] = queue[targetIndex];
          queue[targetIndex] = temp;

          // Reassign priority numbers
          queue.forEach((item, idx) => {
            item.priority = idx + 1;
          });
          this.state.priorityQueue = queue;
          this.recalculateActiveModel();
          this.emitToWindow("state-update", { ...this.state });
        }
        break;
      }

      case "clear-chat": {
        this.state.chatHistory.messages = [];
        this.emitToWindow("state-update", { ...this.state });
        this.addNotification("info", "Chat Cleared", "Conversation history reset.");
        break;
      }
    }
  }

  public recalculateActiveModel() {
    const enabled = this.state.priorityQueue.filter((m) => m.enabled);
    for (const m of enabled) {
      const credit = this.state.credits[m.id];
      if (credit && credit.dailyLimit && credit.requestsUsed / credit.dailyLimit >= 0.8) {
        continue;
      }
      this.state.activeModel = m.id;
      return;
    }
    this.state.activeModel = enabled.length > 0 ? enabled[0].id : "None";
  }

  public triggerRateLimitDemo() {
    this.isSimulatingRateLimit = true;
    this.handleMessage({
      type: "send-prompt",
      payload: "Refactor verifyAccessToken in src/auth/jwt.ts to fix security & expiration issues"
    });
  }

  public triggerQuotaDemo() {
    // Set gemini to 205 / 250 requests (82% limit)
    this.state.credits["gemini-2.5-flash"] = { requestsUsed: 205, dailyLimit: 250 };
    this.addNotification(
      "handoff",
      "Pre-emptive Quota Fallback (82%)",
      "gemini-2.5-flash reached 82% daily quota. Relay pre-emptively handed off to llama-3.3-70b (Groq)."
    );
    this.recalculateActiveModel();
    this.emitToWindow("state-update", { ...this.state });
  }

  public resetDemo() {
    this.state = JSON.parse(JSON.stringify(initialMockRelayState));
    this.editorFile = JSON.parse(JSON.stringify(initialMockEditorFile));
    this.notifications = [];
    this.notifyEditor();
    this.notificationListeners.forEach((l) => l([]));
    this.emitToWindow("state-update", { ...this.state });
    this.addNotification("info", "Reset Complete", "Simulator reset to baseline demonstration state.");
  }

  private async sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async streamString(text: string, delayMs = 18) {
    const tokens = text.match(/(\s+|\S+)/g) || [text];
    for (const token of tokens) {
      this.emitToWindow("stream-token", { token });
      await this.sleep(delayMs);
    }
  }

  private async executeNormalPrompt(promptText: string) {
    const userMsg: Message = {
      role: "user",
      content: promptText,
      timestamp: Date.now()
    };
    this.state.chatHistory.messages.push(userMsg);
    this.emitToWindow("state-update", { ...this.state });
    this.emitToWindow("stream-start");

    await this.sleep(300);

    const activeModel = this.state.activeModel || "gemini-2.5-flash";
    let responseText = "";

    if (promptText.toLowerCase().includes("jwt") || promptText.toLowerCase().includes("verify") || promptText.toLowerCase().includes("auth")) {
      responseText = `Here is the secure, production-ready refactor of **\`verifyAccessToken\`** for **${this.editorFile.fileName}**:\n\n` +
        `\`\`\`typescript\n${fixedCodeSnippet}\n\`\`\`\n\n` +
        `### Key Improvements:\n` +
        `- **Mandatory Environment Variable**: Throws immediately if \`JWT_SECRET\` is missing instead of falling back to insecure hardcoded secrets.\n` +
        `- **Explicit Algorithm Restriction**: Locks decoding to \`HS256\` to prevent algorithm confusion attacks.\n` +
        `- **Cryptographic Expiration Validation**: Rejects expired tokens before returning the user payload.`;
    } else {
      responseText = `I analyzed your prompt and workspace context for **${this.editorFile.fileName}**.\n\n` +
        `Here is the suggested implementation:\n\n` +
        `\`\`\`typescript\n// Optimized solution via ${activeModel}\nexport function processWorkspaceContext() {\n  return {\n    file: "${this.editorFile.path}",\n    status: "healthy",\n    timestamp: ${Date.now()}\n  };\n}\n\`\`\`\n\n` +
        `Click **Insert at cursor** to inject this directly into your file!`;
    }

    await this.streamString(responseText, 16);

    this.emitToWindow("stream-end");

    const assistantMsg: Message = {
      role: "assistant",
      content: responseText,
      timestamp: Date.now(),
      model: activeModel
    };
    this.state.chatHistory.messages.push(assistantMsg);

    // Increment request count
    if (this.state.credits[activeModel]) {
      this.state.credits[activeModel].requestsUsed += 1;
    }

    this.emitToWindow("state-update", { ...this.state });
  }

  private async executeRateLimitFailover(promptText: string) {
    const userMsg: Message = {
      role: "user",
      content: promptText,
      timestamp: Date.now()
    };
    this.state.chatHistory.messages.push(userMsg);
    this.emitToWindow("state-update", { ...this.state });
    this.emitToWindow("stream-start");

    // Start streaming with Gemini
    const primaryModel = "gemini-2.5-flash";
    await this.sleep(300);
    await this.streamString(`Analyzing \`src/auth/jwt.ts\` using ${primaryModel}...\nConnecting to endpoint... `, 20);
    await this.sleep(400);

    // Simulate 429 Rate Limit Interruption
    this.addNotification(
      "handoff",
      "⚡ Rate Limit (HTTP 429) Triggered",
      `gemini-2.5-flash encountered HTTP 429: Too Many Requests. Relay auto-swapping to llama-3.3-70b (Groq)...`
    );

    await this.sleep(600);

    this.addNotification(
      "info",
      "Groq Context Compression",
      "Running fast context summarizer via llama-3.1-8b-instant to compress older conversation turns..."
    );

    // Switch active model to Groq
    const fallbackModel = "llama-3.3-70b";
    this.state.activeModel = fallbackModel;
    this.emitToWindow("state-update", { ...this.state });

    await this.sleep(500);

    const failoverPrefix = `\n\n> ⚠️ **Relay Rate-Limit Recovery**: *Google Gemini hit 429 quota limit. Seamlessly switched to **Groq (${fallbackModel})** with compressed session context.*\n\n`;
    await this.streamString(failoverPrefix, 12);

    const fullResponse =
      `Here is the secure implementation with all vulnerabilities fixed:\n\n` +
      `\`\`\`typescript\n${fixedCodeSnippet}\n\`\`\`\n\n` +
      `### What Relay Solved:\n` +
      `1. **Eliminated Fallback Insecurity**: \`JWT_SECRET\` must be explicitly provided in your environment.\n` +
      `2. **Added Expiry Check**: Validates \`decoded.exp\` timestamp.\n` +
      `3. **Zero Interruption**: When Gemini was throttled, Relay continued generation seamlessly without dropping your session.`;

    await this.streamString(fullResponse, 15);
    this.emitToWindow("stream-end");

    const assistantMsg: Message = {
      role: "assistant",
      content:
        `> ⚠️ **Relay Rate-Limit Recovery**: *Switched to **Groq (${fallbackModel})** due to Gemini HTTP 429.*\n\n` +
        fullResponse,
      timestamp: Date.now(),
      model: fallbackModel
    };
    this.state.chatHistory.messages.push(assistantMsg);

    if (this.state.credits[fallbackModel]) {
      this.state.credits[fallbackModel].requestsUsed += 1;
    }

    this.emitToWindow("state-update", { ...this.state });
  }
}

export const browserSimulator = new BrowserSimulator();
