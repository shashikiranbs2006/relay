import * as vscode from "vscode";
import * as path from "path";
import { ContextPacket, Message } from "../types";
import { WorkspaceIndexer } from "../indexer/WorkspaceIndexer";
import { HistoryManager } from "../storage/HistoryManager";

export class ContextBuilder {
  constructor(
    private readonly workspaceIndexer: WorkspaceIndexer,
    private readonly historyManager: HistoryManager
  ) {}

  /**
   * Compiles the ContextPacket containing active editor code, diagnostics, and session history.
   */
  async buildContext(userPrompt: string): Promise<ContextPacket> {
    const activeEditor = vscode.window.activeTextEditor;
    let activeFileContext = null;

    if (activeEditor) {
      const doc = activeEditor.document;
      const content = doc.getText();
      const relativePath = vscode.workspace.asRelativePath(doc.uri);
      const fileName = path.basename(doc.fileName);
      const language = doc.languageId;
      const cursorLine = activeEditor.selection.active.line + 1; // 1-indexed for display/prompts
      const errors = this.workspaceIndexer.getFileErrorCount(doc.uri);

      activeFileContext = {
        path: relativePath,
        fileName,
        content,
        language,
        cursorLine,
        errorCount: errors
      };
    }

    // Load chat history from storage
    const chatHistory = await this.historyManager.loadHistory();
    
    // As per PRD, keep last 3-4 messages intact
    const recentMessages = chatHistory.messages.slice(-4);
    const historySummary = chatHistory.summary || "";

    // Read all error diagnostics in the workspace
    const diagnostics = this.workspaceIndexer.getAllDiagnostics();

    return {
      activeFile: activeFileContext,
      diagnostics,
      recentMessages,
      historySummary,
      userPrompt
    };
  }

  /**
   * Converts a ContextPacket into a structured system prompt / user message package for the LLM.
   */
  serializeContext(packet: ContextPacket): { systemPrompt: string; messages: Message[] } {
    let systemPrompt = `You are Relay, an elite AI programming assistant integrated directly into VS Code.
Provide clean, correct, and well-structured code. When writing code modifications, wrap them in clear markdown code blocks stating the language.

Your current session context:
`;

    if (packet.historySummary) {
      systemPrompt += `\n### Rolling Conversation Summary:\n${packet.historySummary}\n`;
    }

    if (packet.activeFile) {
      systemPrompt += `\n### Active File Context:
File Path: ${packet.activeFile.path}
Language: ${packet.activeFile.language}
Current Cursor Line: ${packet.activeFile.cursorLine}
Diagnostics (Errors in active file): ${packet.activeFile.errorCount}

Content:
\`\`\`${packet.activeFile.language}
${packet.activeFile.content}
\`\`\`
`;
    }

    if (packet.diagnostics.length > 0) {
      systemPrompt += `\n### Workspace Errors detected:`;
      packet.diagnostics.slice(0, 10).forEach((err) => {
        systemPrompt += `\n- [${err.file}:${err.line}] ${err.message}`;
      });
      if (packet.diagnostics.length > 10) {
        systemPrompt += `\n- ...and ${packet.diagnostics.length - 10} more errors.`;
      }
      systemPrompt += `\n`;
    }

    const messages: Message[] = [];
    
    // Add context-preserved history messages
    packet.recentMessages.forEach((msg) => {
      messages.push({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp
      });
    });

    // Add current user prompt
    messages.push({
      role: "user",
      content: packet.userPrompt,
      timestamp: Date.now()
    });

    return {
      systemPrompt,
      messages
    };
  }
}
