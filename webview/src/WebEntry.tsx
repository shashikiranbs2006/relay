import React from "react";
import App from "./App";
import { VSCodeMockWorkbench } from "./simulator/VSCodeMockWorkbench";

declare function acquireVsCodeApi(): any;

export default function WebEntry() {
  // If running inside the VS Code Webview container, acquireVsCodeApi is injected into the window.
  // We render ONLY the pure, native Relay sidebar interface.
  const isInsideVSCode = typeof acquireVsCodeApi !== "undefined";

  if (isInsideVSCode) {
    return <App />;
  }

  // When loaded in a standard web browser (e.g. Vercel, Netlify, localhost, or portfolio link),
  // wrap it with the interactive VS Code simulator frame and failover demo controls.
  return (
    <VSCodeMockWorkbench>
      <App />
    </VSCodeMockWorkbench>
  );
}
