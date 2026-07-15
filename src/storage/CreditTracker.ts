import * as vscode from "vscode";
import { CreditsState } from "../types";

export class CreditTracker {
  // Configured default free-tier daily limits
  public static readonly DEFAULT_LIMITS: { [modelId: string]: number | null } = {
    "gemini-2.5-flash": 250,
    "gemini-2.5-flash-lite": 1000,
    "llama-3.3-70b": 14400,
    "llama-3.1-8b-instant": 14400,
    "mistral-small-latest": null, // Token-based limit
    "open-mistral-nemo": null     // Token-based limit
  };

  constructor(private readonly context: vscode.ExtensionContext) {}

  private getTodayKey(): string {
    const today = new Date();
    // YYYY-MM-DD
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `relay.credits.${yyyy}-${mm}-${dd}`;
  }

  /**
   * Fetch today's credits state, initializing default values if empty.
   */
  getCredits(): CreditsState {
    const key = this.getTodayKey();
    const raw = this.context.globalState.get<string>(key);
    
    let state: CreditsState = {};
    if (raw) {
      try {
        state = JSON.parse(raw) as CreditsState;
      } catch {
        state = {};
      }
    }

    // Ensure all default models exist in the return object
    for (const [modelId, dailyLimit] of Object.entries(CreditTracker.DEFAULT_LIMITS)) {
      if (!state[modelId]) {
        state[modelId] = {
          requestsUsed: 0,
          dailyLimit
        };
      }
    }

    return state;
  }

  /**
   * Increments the request count for a model.
   */
  async incrementUsage(modelId: string): Promise<CreditsState> {
    const key = this.getTodayKey();
    const state = this.getCredits();
    
    if (state[modelId]) {
      state[modelId].requestsUsed += 1;
    } else {
      state[modelId] = {
        requestsUsed: 1,
        dailyLimit: CreditTracker.DEFAULT_LIMITS[modelId] !== undefined ? CreditTracker.DEFAULT_LIMITS[modelId] : null
      };
    }

    await this.context.globalState.update(key, JSON.stringify(state));
    
    // Clean up old date keys to prevent bloating globalState (optional but good practice)
    this.cleanupOldKeys();

    return state;
  }

  /**
   * Checks if a model has reached or exceeded 80% of its daily quota limit.
   */
  isNearLimit(modelId: string): boolean {
    const state = this.getCredits();
    const tracker = state[modelId];
    if (!tracker || tracker.dailyLimit === null) {
      return false;
    }
    return tracker.requestsUsed >= tracker.dailyLimit * 0.8;
  }

  /**
   * Helper to delete outdated keys.
   */
  private cleanupOldKeys(): void {
    const todayKey = this.getTodayKey();
    const keys = this.context.globalState.keys();
    for (const key of keys) {
      if (key.startsWith("relay.credits.") && key !== todayKey) {
        this.context.globalState.update(key, undefined);
      }
    }
  }
}
