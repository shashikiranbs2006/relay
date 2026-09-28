# Relay: Multi-Model AI Coding Assistant with Intelligent Fallbacks

Relay is a state-of-the-art VS Code extension that connects you to multiple LLM providers (**Google Gemini**, **Groq/Llama**, and **Mistral**) in a single, unified coding sidebar. By utilizing an automated model priority queue and intelligent error recovery, Relay ensures your development flow is never interrupted by rate limits (429s), network issues, or quota exhaustion.

With Relay, you can seamlessly string together multiple free-tier and low-cost API keys, leveraging automated pre-emptive handoffs, conversation compression, and diagnostic context mapping to code continuously without a commercial subscription.

---

## 🌐 Live Interactive Web Simulator (No Install Needed!)

To showcase Relay to recruiters, collaborators, or anyone who doesn't have VS Code installed:

1. Run the interactive web playground locally:
   ```bash
   npm run demo
   ```
   *Opens `http://localhost:5173/` in your browser with a complete interactive VS Code workbench simulator!*

2. **Deploy to Vercel / GitHub Pages** in 1 click:
   ```bash
   npm run build:demo
   ```
   *Generates the standalone static website bundle in `dist-demo/`.*

### What can visitors test in the simulator?
* ⚡ **Simulate 429 Rate Limit**: Watch Gemini hit rate limit, auto-failover to Groq (`llama-3.3-70b`), and summarize context in real-time.
* 📊 **Simulate 80% Quota Trigger**: Experience pre-emptive queue re-routing before quota exhaustion occurs.
* 💻 **Interactive Code Insertion**: Click *"Insert at cursor"* to watch Relay inject fixes directly into the simulated editor and resolve compiler diagnostics!
* 🔄 **Priority Queue Reordering**: Reorder and toggle models dynamically.

---


## 🚀 Key Features

*   **Multi-Model Sidebar Interface:** A sleek, fully interactive dashboard built with React and TypeScript inside your VS Code sidebar.
*   **Intelligent Priority Queue:** Arrange your models by priority in the UI. Relay always chooses the highest-priority model that is enabled and has a configured API key.
*   **Pre-emptive Quota Fallback:** Tracks daily request usage per model. If a model reaches **80% or more of its daily credit quota**, Relay automatically route-fails to the next model *before* a failure occurs.
*   **Dynamic Rate-Limit Handoff:** If a model unexpectedly encounters a rate limit (HTTP 429) or quota exceeded error mid-chat, Relay automatically swaps to the next priority model and transparently retries your request.
*   **Groq-Powered Context Compression:** When switching models during a session, Relay uses `llama-3.1-8b-instant` on Groq to compress your older conversation history into a dense, context-aware summary. This keeps your token usage minimal and leaves the last 3-4 messages intact for precise follow-ups.
*   **Workspace & Diagnostic Context:** Relay automatically indexes workspace files (ignoring common build targets and large files) and appends active editor source code, cursor positions, and workspace compiler errors directly to the prompt payload.
*   **Secure Local Storage:** Your API keys are stored securely using VS Code's native `SecretStorage` API, which encrypts them locally on your machine. Keys are never sent to external telemetry servers.
*   **Interactive Code Insertion:** One-click code generation placement. Insert code generated in the chat window directly at your cursor's current line using VS Code commands.

---

## 🏗️ Under the Hood Architecture

The flow of messages, check cycles, fallbacks, and context compression runs through Relay's orchestration engine:

```mermaid
graph TD
    A[User Submits Prompt] --> B[ContextBuilder: Compiles Active File + Errors]
    B --> C[Orchestrator: Evaluates Priority Queue]
    C --> D{Is Highest Priority Model Available?}
    
    %% Quota check
    D -- Yes --> E{Near 80% Daily Quota Limit?}
    E -- Yes [Pre-emptive Warning] --> H[Trigger Handoff & Compress Context]
    E -- No --> F[Send Request to Selected Model Adapter]
    
    %% API execution and rate limits
    F --> G{API Request Successful?}
    G -- Yes --> I[Stream Token Stream to Sidebar + Increment Usage Counter]
    G -- No [HTTP 429 / Rate Limit] --> H
    
    %% Fallback transition
    H --> J[Find Next Configured & Available Model]
    J --> F
    D -- No --> K[Prompt Config Error]
```

---

## 🛠️ Project Directory Structure

```
relay/
├── dist/                     # Compiled extension and webview bundle
├── resources/                # Assets and extension icons
├── src/                      # Extension backend (VS Code API Integration)
│   ├── indexer/              # Workspace filesystem indexing and diagnostic capture
│   ├── orchestrator/         # Fallback orchestrator, context compiler, and summarizer
│   ├── providers/            # API Adapters for Gemini, Groq, and Mistral
│   ├── sidebar/              # Webview view provider host
│   ├── storage/              # Key storage, history cache, and daily credit tracker
│   └── types/                # Core domain TypeScript interfaces
├── webview/                  # React sidebar application
│   ├── src/
│   │   ├── components/       # Chat, meters, queue list, prompt, context pill, onboarding UI
│   │   ├── hooks/            # State management hooks for sidebar communication
│   │   ├── App.tsx           # Dashboard root
│   │   └── index.css         # Custom styling
│   └── vite.config.ts        # Vite build tool setup
├── esbuild.js                # Core extension bundler configurations
└── package.json              # Extension manifests and contributing endpoints
```

---

## ⚙️ Supported Models & Providers

Relay ships with built-in configurations for the following models:

| Provider | Model ID | Default Daily Request Quota | Focus / Strengths |
| :--- | :--- | :--- | :--- |
| **Google Gemini** | `gemini-2.5-flash` | 250 requests | Fast response, general-purpose coding |
| **Google Gemini** | `gemini-2.5-flash-lite` | 1000 requests | Ultra-fast response, lightweight assistance |
| **Groq (Llama)** | `llama-3.3-70b` | 14,400 requests | Deep logic, complex coding tasks |
| **Groq (Llama)** | `llama-3.1-8b-instant` | 14,400 requests | Blazing fast execution, background summarizer |
| **Mistral** | `mistral-small-latest` | Token-based / Unlimited | Alternative, clean code structure |
| **Mistral** | `open-mistral-nemo` | Token-based / Unlimited | Multi-lingual support, lightweight |

---

## 🏁 Getting Started

### Prerequisites

*   **VS Code** version `1.80.0` or higher.
*   **API Keys** (Free Tier or Paid):
    *   [Google AI Studio](https://aistudio.google.com/) (Gemini)
    *   [Groq Console](https://console.groq.com/) (Llama)
    *   [Mistral Console](https://console.mistral.ai/) (Mistral)

### Installation

1. Clone or download the repository to your local workspace.
2. In VS Code, navigate to the extension package:
   ```bash
   code --install-extension relay-0.1.0.vsix
   ```
   *(Or run the build process below to compile and run in Extension Development Host)*

### Setting Up API Keys

1. When opening Relay in your sidebar for the first time, you will be greeted by the **API Key Settings** screen.
2. Paste at least one valid API key for your chosen provider (e.g., Groq API key).
3. Click **Save and Activate Relay**.
4. You can update or modify these keys at any time by clicking the **Settings (gear)** icon at the top right of the sidebar.

---

## 💻 Development & Build Setup

To set up your local development environment:

### 1. Install Workspace and Webview Dependencies
```bash
# Install root (extension) dependencies
npm install

# Install sidebar webview dependencies
npm run webview:install
```

### 2. Build the Extension
Build both the React webview app and the TypeScript backend extension:
```bash
# Compiles Vite webview first, then esbuild targets
npm run build-all
```

### 3. Watch for Changes (Recommended for development)
To automatically compile changes as you modify files:
```bash
# Run watcher in terminal
npm run watch
```

### 4. Running/Debugging in VS Code
1. Open the project folder in VS Code.
2. Press `F5` (or click `Run and Debug` -> `Run Extension`).
3. A new **[Extension Development Host]** window will open with Relay active.

---

## 🔒 Security & Privacy

Relay is built with strict privacy standards:
*   **Encrypt on Disk:** API keys are never stored in plain text configuration files. They are saved directly inside VS Code's native `SecretStorage` API (which uses OS-level credential managers like Windows Credential Manager, macOS Keychain, or Linux Keyring).
*   **No Middleware:** Communication goes directly from your local machine to the official Gemini, Groq, and Mistral API endpoints. Your source code and prompts are never routed through third-party servers.

---

## 📄 License

This project is licensed under the MIT License. See the LICENSE file for details.
