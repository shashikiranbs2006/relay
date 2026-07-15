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
      // Mock for browser environment
      vscodeInstance = {
        postMessage: (message: any) => {
          console.log("Mock VS Code postMessage:", message);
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
