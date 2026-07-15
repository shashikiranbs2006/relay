import * as vscode from "vscode";
import { SidebarProvider } from "./sidebar/SidebarProvider";
import { KeyStorage } from "./storage/KeyStorage";
import { CreditTracker } from "./storage/CreditTracker";
import { HistoryManager } from "./storage/HistoryManager";
import { WorkspaceIndexer } from "./indexer/WorkspaceIndexer";
import { Orchestrator } from "./orchestrator/Orchestrator";

export function activate(context: vscode.ExtensionContext) {
  console.log("Relay Extension is now active.");

  // 1. Initialize State Managers
  const keyStorage = new KeyStorage(context);
  const creditTracker = new CreditTracker(context);
  const historyManager = new HistoryManager(context);
  const workspaceIndexer = new WorkspaceIndexer();

  // 2. Initialize and Register Sidebar Panel Provider
  const sidebarProvider = new SidebarProvider(
    context,
    keyStorage,
    creditTracker,
    historyManager,
    workspaceIndexer
  );

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      SidebarProvider.VIEW_TYPE,
      sidebarProvider
    )
  );

  // 3. Initialize Orchestrator and wire mutual dependency back to sidebar provider
  const orchestrator = new Orchestrator(
    keyStorage,
    creditTracker,
    historyManager,
    workspaceIndexer,
    sidebarProvider
  );
  sidebarProvider.setOrchestrator(orchestrator);

  // 4. Register commands
  const insertCodeCommand = vscode.commands.registerCommand(
    "relay.insertCode",
    async (code: string) => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage("Relay: Open a text editor first to insert code.");
        return;
      }

      const document = editor.document;
      const selection = editor.selection;

      // Build a WorkspaceEdit transaction to insert code at current selection/cursor position
      const workspaceEdit = new vscode.WorkspaceEdit();
      workspaceEdit.insert(document.uri, selection.active, code);

      const success = await vscode.workspace.applyEdit(workspaceEdit);
      if (success) {
        // Adjust selection cursor to be at the end of inserted block
        // Option to reveal is fine.
      } else {
        vscode.window.showErrorMessage("Relay: Failed to insert code block.");
      }
    }
  );

  context.subscriptions.push(insertCodeCommand);

  // 5. Trigger Initial workspace indexing on load
  workspaceIndexer.startIndexing();

  // Re-run indexing on workspace folder changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      workspaceIndexer.startIndexing();
      sidebarProvider.syncState();
    })
  );
}

export function deactivate() {
  console.log("Relay Extension has been deactivated.");
}
