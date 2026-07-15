import * as vscode from "vscode";
import * as path from "path";
import { FileNode, DiagnosticIssue } from "../types";

export class WorkspaceIndexer {
  private fileIndex = new Map<string, FileNode>();

  constructor() {}

  /**
   * Scans the workspace folders, reads statistics, and saves files to the index.
   */
  async startIndexing(): Promise<void> {
    this.fileIndex.clear();

    const folders = vscode.workspace.workspaceFolders;
    if (!folders || folders.length === 0) {
      return;
    }

    try {
      // Find all files, excluding common build/dependency artifacts
      const files = await vscode.workspace.findFiles(
        "**/*",
        "**/{node_modules,.git,dist,build,out,bin,obj,target,vendor}/**"
      );

      for (const fileUri of files) {
        try {
          const stat = await vscode.workspace.fs.stat(fileUri);
          
          // Skip large files (> 100 KB) to save memory and context window
          if (stat.size > 100 * 1024) {
            continue;
          }

          const relativePath = vscode.workspace.asRelativePath(fileUri);
          const fileName = path.basename(fileUri.fsPath);
          const extension = path.extname(fileName).toLowerCase();

          this.fileIndex.set(fileUri.toString(), {
            path: fileUri.fsPath,
            fileName,
            language: this.mapExtensionToLanguage(extension),
            size: stat.size,
            lastModified: stat.mtime
          });
        } catch {
          // File stat failed, skip silently
        }
      }
      console.log(`Relay Indexer: Indexed ${this.fileIndex.size} files.`);
    } catch (e) {
      console.error("Relay Indexer Error:", e);
    }
  }

  /**
   * Retrieves diagnostic warning/error count for a single file.
   */
  getFileErrorCount(uri: vscode.Uri): number {
    const diagnostics = vscode.languages.getDiagnostics(uri);
    return diagnostics.filter(
      (d) => d.severity === vscode.DiagnosticSeverity.Error
    ).length;
  }

  /**
   * Collects all errors across all files in the current workspace.
   */
  getAllDiagnostics(): DiagnosticIssue[] {
    const diagnosticsList: DiagnosticIssue[] = [];
    const entries = vscode.languages.getDiagnostics();

    for (const [uri, diagArray] of entries) {
      const errors = diagArray.filter(
        (d) => d.severity === vscode.DiagnosticSeverity.Error
      );

      for (const err of errors) {
        const fileRelative = vscode.workspace.asRelativePath(uri);
        diagnosticsList.push({
          file: fileRelative,
          line: err.range.start.line + 1, // 1-indexed
          message: err.message,
          severity: "error"
        });
      }
    }

    return diagnosticsList;
  }

  /**
   * Returns details of all files in the index.
   */
  getFiles(): FileNode[] {
    return Array.from(this.fileIndex.values());
  }

  private mapExtensionToLanguage(ext: string): string {
    const mapping: { [key: string]: string } = {
      ".ts": "typescript",
      ".tsx": "typescriptreact",
      ".js": "javascript",
      ".jsx": "javascriptreact",
      ".py": "python",
      ".go": "go",
      ".rs": "rust",
      ".html": "html",
      ".css": "css",
      ".json": "json",
      ".md": "markdown",
      ".java": "java",
      ".cpp": "cpp",
      ".c": "c",
      ".sh": "bash"
    };
    return mapping[ext] || "plaintext";
  }
}
