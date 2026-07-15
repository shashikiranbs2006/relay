import * as vscode from "vscode";
import { SavedKeys } from "../types";

export class KeyStorage {
  private static readonly SECRET_KEY = "relay.apiKeys";

  constructor(private readonly context: vscode.ExtensionContext) {}

  /**
   * Retrieves all saved API keys securely.
   */
  async getKeys(): Promise<SavedKeys> {
    const raw = await this.context.secrets.get(KeyStorage.SECRET_KEY);
    if (!raw) {
      return { groq: "", gemini: "", mistral: "" };
    }
    try {
      return JSON.parse(raw) as SavedKeys;
    } catch {
      return { groq: "", gemini: "", mistral: "" };
    }
  }

  /**
   * Stores API keys securely.
   */
  async saveKeys(keys: Partial<SavedKeys>): Promise<void> {
    const currentKeys = await this.getKeys();
    const newKeys: SavedKeys = {
      groq: (keys.groq !== undefined ? keys.groq : currentKeys.groq).trim(),
      gemini: (keys.gemini !== undefined ? keys.gemini : currentKeys.gemini).trim(),
      mistral: (keys.mistral !== undefined ? keys.mistral : currentKeys.mistral).trim()
    };
    await this.context.secrets.store(KeyStorage.SECRET_KEY, JSON.stringify(newKeys));
  }

  /**
   * Checks which API keys are configured (without returning the actual keys).
   */
  async hasKeys(): Promise<{ groq: boolean; gemini: boolean; mistral: boolean }> {
    const keys = await this.getKeys();
    return {
      groq: !!keys.groq,
      gemini: !!keys.gemini,
      mistral: !!keys.mistral
    };
  }
}
