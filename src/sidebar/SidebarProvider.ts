import * as vscode from "vscode";
import { getWebviewHtml } from "./getWebviewHtml";
import { KeyStorage } from "../storage/KeyStorage";
import { CreditTracker } from "../storage/CreditTracker";
import { HistoryManager } from "../storage/HistoryManager";
import { WorkspaceIndexer } from "../indexer/WorkspaceIndexer";
import { Orchestrator } from "../orchestrator/Orchestrator";
import { ModelConfig, RelayState } from "../types";

export class SidebarProvider implements vscode.WebviewViewProvider {
  public static readonly VIEW_TYPE = "relay-sidebar-view";
  private _view?: vscode.WebviewView;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly keyStorage: KeyStorage,
    private readonly creditTracker: CreditTracker,
    private readonly historyManager: HistoryManager,
    private readonly workspaceIndexer: WorkspaceIndexer,
    private orchestrator?: Orchestrator
  ) {}

  /**
   * Set the orchestrator reference (injected after creation to resolve mutual dependencies).
   */
  public setOrchestrator(orchestrator: Orchestrator) {
    this.orchestrator = orchestrator;
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void | Thenable<void> {
    this._view = webviewView;

    // Configure webview options
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri]
    };

    // Load HTML markup
    webviewView.webview.html = getWebviewHtml(webviewView.webview, this.context.extensionUri);

    // Listen to messages from webview React UI
    webviewView.webview.onDidReceiveMessage(async (data) => {
      switch (data.type) {
        case "request-state":
          await this.syncState();
          break;
        case "save-keys": {
          await this.keyStorage.saveKeys(data.payload);
          vscode.window.showInformationMessage("Relay: API keys saved successfully.");
          await this.syncState();
          break;
        }
        case "send-prompt": {
          if (this.orchestrator) {
            try {
              await this.orchestrator.handleUserPrompt(data.payload);
            } catch (err: any) {
              this.postMessage({ type: "stream-error" });
              vscode.window.showErrorMessage(`Relay Error: ${err.message || err}`);
            }
          }
          break;
        }
        case "insert-code": {
          // Call the VS Code command we register in extension.ts
          await vscode.commands.executeCommand("relay.insertCode", data.payload);
          break;
        }
        case "toggle-model": {
          const { modelId, enabled } = data.payload;
          await this.updateModelConfig(modelId, enabled, undefined);
          await this.syncState();
          break;
        }
        case "move-model": {
          const { modelId, direction } = data.payload;
          await this.shiftModelPriority(modelId, direction);
          await this.syncState();
          break;
        }
        case "clear-chat": {
          await this.historyManager.clearHistory();
          await this.syncState();
          break;
        }
      }
    });

    // Update active editor state on editor shifts
    this.context.subscriptions.push(
      vscode.window.onDidChangeActiveTextEditor(async () => {
        await this.syncState();
      }),
      vscode.workspace.onDidChangeTextDocument(async (e) => {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor && e.document === activeEditor.document) {
          await this.syncState();
        }
      })
    );
  }

  /**
   * Sends a message directly to the webview client.
   */
  public postMessage(message: any) {
    if (this._view) {
      this._view.webview.postMessage(message);
    }
  }

  /**
   * Compiles the current application state and updates the webview frontend.
   */
  public async syncState() {
    if (!this._view) {
      return;
    }

    const hasKeys = await this.keyStorage.hasKeys();
    const priorityQueue = this.getModelConfigs();
    const credits = this.creditTracker.getCredits();
    const chatHistory = await this.historyManager.loadHistory();

    // Context from the active editor
    const activeEditor = vscode.window.activeTextEditor;
    let activeFile = null;
    let activeModel = "None";

    if (activeEditor) {
      const doc = activeEditor.document;
      const fileName = path.basename(doc.fileName);
      const errors = this.workspaceIndexer.getFileErrorCount(doc.uri);

      activeFile = {
        path: doc.fileName,
        fileName,
        errorCount: errors
      };
    }

    if (this.orchestrator) {
      activeModel = await this.orchestrator.getActiveModel();
    }

    const state: RelayState = {
      hasKeys,
      priorityQueue,
      credits,
      chatHistory,
      activeFile,
      activeModel
    };

    this.postMessage({
      type: "state-update",
      payload: state
    });
  }

  /**
   * Retrieves priority configs from Workspace Settings.
   */
  public getModelConfigs(): ModelConfig[] {
    const config = vscode.workspace.getConfiguration("relay");
    const queue = config.get<ModelConfig[]>("priorityQueue");
    
    const defaults: ModelConfig[] = [
      { id: "gemini-2.5-flash", provider: "gemini", enabled: true, priority: 1 },
      { id: "llama-3.3-70b", provider: "groq", enabled: true, priority: 2 },
      { id: "mistral-small-latest", provider: "mistral", enabled: true, priority: 3 },
      { id: "llama-3.1-8b-instant", provider: "groq", enabled: true, priority: 4 }
    ];

    if (!queue || !Array.isArray(queue) || queue.length === 0) {
      return defaults;
    }

    // Ensure all standard keys exist
    const merged = [...queue];
    for (const d of defaults) {
      if (!merged.some((m) => m.id === d.id)) {
        merged.push(d);
      }
    }
    return merged.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Updates settings property for a specific model.
   */
  private async updateModelConfig(modelId: string, enabled?: boolean, priority?: number) {
    const queue = this.getModelConfigs();
    const item = queue.find((m) => m.id === modelId);
    if (item) {
      if (enabled !== undefined) item.enabled = enabled;
      if (priority !== undefined) item.priority = priority;
      
      const config = vscode.workspace.getConfiguration("relay");
      await config.update("priorityQueue", queue, vscode.ConfigurationTarget.Global);
    }
  }

  /**
   * Handles Move Up/Down commands for priority sorting.
   */
  private async shiftModelPriority(modelId: string, direction: "up" | "down") {
    const queue = this.getModelConfigs();
    const index = queue.findIndex((m) => m.id === modelId);
    if (index === -1) return;

    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= queue.length) return;

    // Swap priority tags
    const temp = queue[index].priority;
    queue[index].priority = queue[swapIndex].priority;
    queue[swapIndex].priority = temp;

    // Re-sort
    queue.sort((a, b) => a.priority - b.priority);
    // Reset priority index tags explicitly to 1...N
    queue.forEach((m, idx) => {
      m.priority = idx + 1;
    });

    const config = vscode.workspace.getConfiguration("relay");
    await config.update("priorityQueue", queue, vscode.ConfigurationTarget.Global);
  }
}
