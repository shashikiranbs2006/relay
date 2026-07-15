import * as vscode from "vscode";
import * as path from "path";

export function getWebviewHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  // Local path to main script and style in the dist/webview directory
  const scriptPathOnDisk = vscode.Uri.file(
    path.join(extensionUri.fsPath, "dist", "webview", "main.js")
  );
  const stylePathOnDisk = vscode.Uri.file(
    path.join(extensionUri.fsPath, "dist", "webview", "main.css")
  );

  // Convert disk paths to URIs that VS Code can load
  const scriptUri = webview.asWebviewUri(scriptPathOnDisk);
  const styleUri = webview.asWebviewUri(stylePathOnDisk);

  // Use a nonce to restrict the scripts that can run
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <!--
    Use a content security policy to only allow loading images from https or our extension directory,
    and only allow scripts that have a specific nonce.
  -->
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} https:; connect-src *;">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link href="${styleUri}" rel="stylesheet" />
  <title>Relay Assistant</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function getNonce(): string {
  let text = "";
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
