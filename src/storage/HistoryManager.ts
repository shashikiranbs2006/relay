import * as vscode from "vscode";
import { ChatHistory, Message } from "../types";

export class HistoryManager {
  constructor(private readonly context: vscode.ExtensionContext) {}

  private getWorkspaceId(): string {
    const folders = vscode.workspace.workspaceFolders;
    if (folders && folders.length > 0) {
      return folders[0].uri.toString();
    }
    return "global-relay-workspace";
  }

  private getHistoryKey(): string {
    const id = encodeURIComponent(this.getWorkspaceId());
    return `relay.history.${id}`;
  }

  /**
   * Retrieves chat history for the active workspace.
   */
  async loadHistory(): Promise<ChatHistory> {
    const key = this.getHistoryKey();
    const raw = this.context.globalState.get<string>(key);
    
    const todayStr = new Date().toISOString().split("T")[0];

    if (!raw) {
      return {
        sessionDate: todayStr,
        summary: "",
        messages: []
      };
    }

    try {
      const history = JSON.parse(raw) as ChatHistory;
      
      // If it's a new day, we reset message log but keep the rolling summary context
      if (history.sessionDate !== todayStr) {
        history.sessionDate = todayStr;
        history.messages = [];
        // Save the updated today structural config
        await this.saveHistory(history);
      }
      return history;
    } catch {
      return {
        sessionDate: todayStr,
        summary: "",
        messages: []
      };
    }
  }

  /**
   * Persists chat history.
   */
  async saveHistory(history: ChatHistory): Promise<void> {
    const key = this.getHistoryKey();
    await this.context.globalState.update(key, JSON.stringify(history));
  }

  /**
   * Clears the current workspace chat history.
   */
  async clearHistory(): Promise<ChatHistory> {
    const key = this.getHistoryKey();
    const todayStr = new Date().toISOString().split("T")[0];
    const cleared: ChatHistory = {
      sessionDate: todayStr,
      summary: "",
      messages: []
    };
    await this.context.globalState.update(key, JSON.stringify(cleared));
    return cleared;
  }

  /**
   * Appends a message to the active workspace history.
   */
  async appendMessage(role: "user" | "assistant", content: string, model?: string): Promise<ChatHistory> {
    const history = await this.loadHistory();
    const newMessage: Message = {
      role,
      content,
      timestamp: Date.now(),
      model
    };
    history.messages.push(newMessage);
    await this.saveHistory(history);
    return history;
  }
}
