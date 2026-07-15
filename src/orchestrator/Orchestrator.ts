import * as vscode from "vscode";
import { KeyStorage } from "../storage/KeyStorage";
import { CreditTracker } from "../storage/CreditTracker";
import { HistoryManager } from "../storage/HistoryManager";
import { WorkspaceIndexer } from "../indexer/WorkspaceIndexer";
import { SidebarProvider } from "../sidebar/SidebarProvider";
import { ContextBuilder } from "./ContextBuilder";
import { Compressor } from "./Compressor";
import { BaseProvider } from "../providers/BaseProvider";
import { GroqProvider } from "../providers/GroqProvider";
import { GeminiProvider } from "../providers/GeminiProvider";
import { MistralProvider } from "../providers/MistralProvider";
import { ModelConfig, Message } from "../types";

export class Orchestrator {
  private readonly contextBuilder: ContextBuilder;
  private readonly compressor: Compressor;
  private readonly providers: { [providerName: string]: BaseProvider } = {};
  
  // Cache of the currently active model ID in this session
  private activeModelId: string = "";

  constructor(
    private readonly keyStorage: KeyStorage,
    private readonly creditTracker: CreditTracker,
    private readonly historyManager: HistoryManager,
    private readonly workspaceIndexer: WorkspaceIndexer,
    private readonly sidebarProvider: SidebarProvider
  ) {
    this.contextBuilder = new ContextBuilder(workspaceIndexer, historyManager);
    this.compressor = new Compressor();
    
    // Wire adapters
    this.providers["groq"] = new GroqProvider();
    this.providers["gemini"] = new GeminiProvider();
    this.providers["mistral"] = new MistralProvider();
  }

  /**
   * Evaluates the priority queue and keys to return the first eligible model.
   */
  async getActiveModel(): Promise<string> {
    const queue = this.sidebarProvider.getModelConfigs();
    const keys = await this.keyStorage.hasKeys();
    
    const enabledModels = queue.filter((m) => m.enabled);

    for (const model of enabledModels) {
      const provider = model.provider.toLowerCase() as keyof typeof keys;
      
      // Ensure key exists
      if (!keys[provider]) {
        continue;
      }

      // Ensure model is within 80% daily quota limit
      if (this.creditTracker.isNearLimit(model.id)) {
        continue;
      }

      return model.id;
    }

    // Fallback: If all are above 80% or keyless, return the first enabled model with a key
    for (const model of enabledModels) {
      const provider = model.provider.toLowerCase() as keyof typeof keys;
      if (keys[provider]) {
        return model.id;
      }
    }

    return "";
  }

  /**
   * Process the user's prompt, streaming responses, tracking usage, and running handoffs.
   */
  async handleUserPrompt(promptText: string): Promise<void> {
    let activeModel = await this.getActiveModel();
    if (!activeModel) {
      throw new Error("No configured models with API keys found. Please check settings.");
    }

    // Set active cache
    this.activeModelId = activeModel;

    // 1. Check if model is near the 80% limit before we send.
    // If so, trigger pre-emptive handoff.
    if (this.creditTracker.isNearLimit(activeModel)) {
      const nextModel = await this.triggerHandoff(activeModel, "quota warning");
      if (nextModel) {
        activeModel = nextModel;
      }
    }

    let retryCount = 0;
    const maxRetries = 3;

    while (retryCount < maxRetries) {
      try {
        // Send state updates to lock UI into loading status
        this.sidebarProvider.postMessage({ type: "stream-start" });

        // Add the user message to history
        await this.historyManager.appendMessage("user", promptText);
        await this.sidebarProvider.syncState();

        // 2. Assemble context packet
        const packet = await this.contextBuilder.buildContext(promptText);
        const { systemPrompt, messages } = this.contextBuilder.serializeContext(packet);

        const keys = await this.keyStorage.getKeys();
        const config = this.getModelConfig(activeModel);
        
        if (!config) {
          throw new Error(`Model configuration not found for: ${activeModel}`);
        }

        const providerKey = keys[config.provider.toLowerCase() as keyof typeof keys];
        const providerAdapter = this.providers[config.provider.toLowerCase()];

        if (!providerKey || !providerAdapter) {
          throw new Error(`Key or adapter not loaded for provider: ${config.provider}`);
        }

        // 3. Initiate Stream
        let fullResponse = "";
        const stream = providerAdapter.streamChat(systemPrompt, messages, providerKey, activeModel);

        for await (const chunk of stream) {
          fullResponse += chunk;
          this.sidebarProvider.postMessage({
            type: "stream-token",
            payload: { token: chunk }
          });
        }

        // Stream completed successfully!
        this.sidebarProvider.postMessage({ type: "stream-end" });

        // 4. Save response to chat history
        await this.historyManager.appendMessage("assistant", fullResponse, activeModel);
        
        // 5. Increment daily credit usage
        await this.creditTracker.incrementUsage(activeModel);
        
        // Final State Sync
        await this.sidebarProvider.syncState();
        break;

      } catch (err: any) {
        console.error("Orchestrator Call Error:", err);

        // Check if error is due to Rate Limit / Quota Exceeded (429)
        const isRateLimit = err.message === "RATE_LIMIT_EXCEEDED" || 
                            String(err.message).includes("429") ||
                            String(err.message).toLowerCase().includes("quota");

        if (isRateLimit && retryCount < maxRetries - 1) {
          // Clean up the unsaved turn from history to prevent duplication on retry
          const history = await this.historyManager.loadHistory();
          history.messages.pop(); // Remove the user message
          await this.historyManager.saveHistory(history);

          // Trigger Handoff & Compression
          const nextModel = await this.triggerHandoff(activeModel, "rate limit");
          if (nextModel) {
            activeModel = nextModel;
            retryCount++;
            vscode.window.showWarningMessage(`Relay: Retrying prompt with ${activeModel}...`);
            continue; // Retry loop with new model
          }
        }

        // Unrecoverable or out of models, throw error back
        this.sidebarProvider.postMessage({ type: "stream-error" });
        throw err;
      }
    }
  }

  /**
   * Compresses dialog log context and transitions to the next priority model.
   */
  private async triggerHandoff(currentModelId: string, reason: "quota warning" | "rate limit"): Promise<string | null> {
    const queue = this.sidebarProvider.getModelConfigs();
    const enabledModels = queue.filter((m) => m.enabled);
    const keys = await this.keyStorage.hasKeys();
    
    // Find next eligible model in priority
    const currentIndex = enabledModels.findIndex((m) => m.id === currentModelId);
    let nextModel: ModelConfig | undefined;

    for (let i = currentIndex + 1; i < enabledModels.length; i++) {
      const m = enabledModels[i];
      const provider = m.provider.toLowerCase() as keyof typeof keys;
      if (keys[provider] && !this.creditTracker.isNearLimit(m.id)) {
        nextModel = m;
        break;
      }
    }

    // If no subsequent models, look from the top of the queue for anything with keys
    if (!nextModel) {
      for (const m of enabledModels) {
        if (m.id === currentModelId) continue;
        const provider = m.provider.toLowerCase() as keyof typeof keys;
        if (keys[provider]) {
          nextModel = m;
          break;
        }
      }
    }

    if (!nextModel) {
      vscode.window.showErrorMessage(
        "Relay Handoff Failed: No alternative models are enabled and configured with API keys."
      );
      return null;
    }

    // 1. Perform Context Compression
    const history = await this.historyManager.loadHistory();
    const providerKeys = await this.keyStorage.getKeys();

    if (providerKeys.groq) {
      vscode.window.showInformationMessage("Relay: Compressing conversation history before handoff...");
      
      // We summarize the current history including recent messages
      const summary = await this.compressor.summarizeHistory(
        history.messages,
        providerKeys.groq,
        history.summary
      );

      // Keep only the last 3 turns intact
      const intactMessages = history.messages.slice(-3);

      history.summary = summary;
      history.messages = intactMessages;
      await this.historyManager.saveHistory(history);
    } else {
      // Fallback: If no Groq key, we simply slice without compression summary
      const intactMessages = history.messages.slice(-4);
      history.messages = intactMessages;
      await this.historyManager.saveHistory(history);
    }

    // 2. Perform Handoff Switch
    this.activeModelId = nextModel.id;
    
    // Set current model as near limit if handoff reason was a rate limit to prevent choosing it again
    if (reason === "rate limit") {
      // Artificially increment usage to trigger limits check
      await this.creditTracker.incrementUsage(currentModelId);
    }

    // Show silent user toast notification
    const shortOld = currentModelId.replace("-instant", "").replace("-versatile", "").replace("-latest", "");
    const shortNew = nextModel.id.replace("-instant", "").replace("-versatile", "").replace("-latest", "");
    
    vscode.window.showInformationMessage(
      `Switched to ${shortNew} — ${shortOld} ${reason === "rate limit" ? "rate limited" : "quota low"}`
    );

    // Sync State
    await this.sidebarProvider.syncState();

    return nextModel.id;
  }

  private getModelConfig(modelId: string): ModelConfig | undefined {
    return this.sidebarProvider.getModelConfigs().find((m) => m.id === modelId);
  }
}
