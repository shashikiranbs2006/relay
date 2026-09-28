import { browserSimulator } from "../simulator/browserSimulator";

declare function acquireVsCodeApi(): {
  postMessage(message: any): void;
  getState(): any;
  setState(state: any): void;
};

interface VSCodeApi {
  postMessage(message: any): void;
  getState(): any;
  setState(state: any): void;
}

let vscodeInstance: VSCodeApi | undefined;

export function useVSCode(): VSCodeApi {
  if (!vscodeInstance) {
    if (typeof acquireVsCodeApi !== "undefined") {
      vscodeInstance = acquireVsCodeApi();
    } else {
      // Standalone browser / simulator environment
      // Trigger initial state sync
      browserSimulator.handleMessage({ type: "request-state" });

      vscodeInstance = {
        postMessage: (message: any) => {
          browserSimulator.handleMessage(message);
        },
        getState: () => {
          return {};
        },
        setState: (state: any) => {
          console.log("Mock VS Code setState:", state);
        }
      };
    }
  }
  return vscodeInstance;
}
