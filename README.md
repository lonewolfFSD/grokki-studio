<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/qiro_wordmark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/qiro_wordmark_light.png">
    <img src="assets/qiro_wordmark.png" alt="Qiro Studio" width="460">
  </picture>
  <p><strong>Local-first AI desktop workspace & autonomous Windows agent.</strong></p>

  <p>
    <img alt="Platform" src="https://img.shields.io/badge/Windows-10%20%7C%2011-18181b?style=flat&logo=windows&logoColor=white&labelColor=09090b">
    <img alt="Electron" src="https://img.shields.io/badge/Electron-44.7-18181b?style=flat&logo=electron&logoColor=61DAFB&labelColor=09090b">
    <img alt="React" src="https://img.shields.io/badge/React-19.3-18181b?style=flat&logo=react&logoColor=61DAFB&labelColor=09090b">
    <img alt="MCP" src="https://img.shields.io/badge/MCP-OAuth%202.1%20%2B%20SDK%201.32-18181b?style=flat&labelColor=09090b">
    <img alt="License" src="https://img.shields.io/badge/License-MIT-18181b?style=flat&labelColor=09090b">
  </p>

  <p>
    <a href="#features"><strong>Features</strong></a> ·
    <a href="#models--local-inference"><strong>Models & Local</strong></a> ·
    <a href="#plugins--mcp-oauth-21"><strong>Plugins & MCP</strong></a> ·
    <a href="#agent-mode--diff-canvas"><strong>Agent Mode</strong></a> ·
    <a href="#installation"><strong>Installation</strong></a> ·
    <a href="#packaging"><strong>Packaging</strong></a>
  </p>
  <br />
</div>

<p align="center">
  <img src="assets/screenshots/Grokki Studio BLURRED.png" alt="Qiro Studio Workspace" width="100%">
</p>

---

## Overview

**Qiro Studio** is an open-source, native Windows AI workspace that combines fast everyday chat, an autonomous coding & OS agent, local GGUF/Ollama model execution, a built-in persistent browser, scheduled background tasks, and 1-click OAuth 2.1 MCP plugins — all in one fast desktop app.

---

## Features

| Area | What it does |
| :--- | :--- |
| **Chat & Agent Modes** | Switch seamlessly between fast conversational chat and multi-turn autonomous project & OS execution with locked workspace roots. |
| **Unified Diff Canvas & Find** | Every file edit made by Agent Mode appears in an end-of-turn summary (`N files changed +A -D`); click any file to inspect syntax-highlighted unified LCS diffs with inline word-level highlights and in-code search (`Aa`, `ab`, `.*`). |
| **1-Click MCP OAuth 2.1 Plugins** | Connect GitHub, Cloudflare, Vercel, Linear, Figma, Slack, Notion, Supabase, Stripe, PostHog, Atlassian, Asana, HubSpot, Neon, PayPal, and more via native browser OAuth 2.1, plus Google Workspace, WhatsApp QR, Obsidian Vault, and custom `stdio` / `streamable-http` MCP servers. |
| **Qiro Local (GGUF + Ollama)** | Run models 100% offline directly from Hugging Face GGUF weights or Ollama, with in-app downloads, progress tracking, and zero external dependencies. |
| **Dual-Battle Arena** | Run any two local, free, or cloud models side-by-side on the same prompt and compare latency, tokens, and answers directly. |
| **Built-in Persistent Browser** | Side-pane webview browser with persistent tabs across restarts, alongside a Workspace File Explorer and integrated Terminal. |
| **Scheduled Tasks** | Create recurring or one-shot background agent tasks with cron/interval scheduling and automatic execution. |
| **Agent Skills (`SKILL.md`)** | Reusable first-person behavioral playbooks with YAML frontmatter, drag-and-drop import, and AI-assisted generation. |
| **Persistent Memory (LanceDB)** | Local episodic vector memory and quick-capture notes that carry context across sessions. |
| **Native Windows OS Agency** | Zero-token UI Automation (`agent-desktop`) snapshots, background element clicks, typing, and multimodal vision fallback. |
| **Dynamic Island & Voice** | Floating desktop capsule (`Alt + Q`), speech-to-text dictation (`Ctrl + Space`), and neural TTS (ElevenLabs, local VoiceStudio, Edge TTS). |
| **Pocket Qiro (LAN Mobile)** | Pair your phone over local Wi-Fi (`http://<LAN_IP>:8765`) via QR code for mobile chat and file beaming — no cloud relay. |
| **Auto-Update** | Automatically checks GitHub Releases in the background, downloads new installers atomically, and installs on restart. |

---

## Models & Local Inference

Qiro Studio lets you mix **local offline models**, **free cloud routes**, and **BYOK API providers** from a single selector in the chat input:

- **Qiro Local**: Direct GGUF execution (Hugging Face downloads) + automatic **Ollama** detection and in-app model pulling.
- **Cloud Providers (BYOK)**: Google Gemini, OpenAI, Anthropic/OpenRouter, DeepSeek, Groq, and xAI.
- **Smart Auto-Routing**: Automatically selects and falls back across configured models.

---

## Plugins & MCP OAuth 2.1

Qiro Studio ships with a curated plugin store and live MCP registry supporting:

- **1-Click OAuth 2.1 MCP**: Cloudflare, GitHub, Vercel, Linear, Figma, Slack, Notion, Supabase, Stripe, PostHog, Atlassian (Jira & Confluence), Asana, HubSpot, Intercom, Canva, Webflow, Sentry, Neon Postgres, PayPal, monday.com.
- **Native Workspace Bridges**: Google Workspace (Gmail, Drive, Calendar, Docs, Sheets), Obsidian Vault, WhatsApp (QR pairing), and Desktop Automation (`agent-desktop`).
- **Verified REST & API Integrations**: ElevenLabs, OpenAI Platform, Discord, Telegram, Spotify, Twitch, Chess.com, Reddit, Zotero, Wolfram Alpha, and more.
- **Custom MCP Servers**: Add any `stdio`, `streamable-http`, or `sse` server, or import standard `mcpServers` JSON directly.

---

## Agent Mode & Diff Canvas

- **Locked Workspace Root**: Scope file reads, edits, and terminal commands strictly to your selected project folder.
- **Permission Tiers**: `Read-Only`, `Workspace-Write`, `Full-System`, and `Turbo`.
- **Effort Dial**: Control multi-turn step budgets (`Low`, `Medium`, `High`).
- **Live Diff Review & Undo**: Review exact `+`/`-` hunks in the right-hand Artifact Canvas and revert turn changes cleanly from the Undo modal.

---

## Installation

### Prerequisites
- **OS**: Windows 10 or Windows 11 (64-bit)
- **Node.js**: v18.0.0 or higher

### Run from Source

```bash
# Clone the repository
git clone https://github.com/lonewolfFSD/qiro-studio.git
cd qiro-studio

# Install dependencies
npm install

# Launch in development mode with Vite HMR
npm run dev
```

### Keyboard Shortcuts
- **`Alt + Q`** — Summon or dismiss the Dynamic Island
- **`Ctrl + Space`** — Floating voice dictation capsule
- **`Ctrl + K`** — Quick search across conversations
- **`Ctrl + ,`** — Open Studio Settings

---

## Packaging

Build a standalone Windows NSIS installer via `electron-builder`:

```bash
npm run dist
```

The installer is output to:

```text
release/Qiro.Studio-Setup-<version>.exe
```

---

## Privacy & Local Storage

- All API keys, OAuth tokens, conversations, skills, and vector memories stay on your machine under `%APPDATA%\Qiro Studio` (with automatic one-time migration from legacy `Grokki Studio` installs).
- Switch to **Qiro Local** or **Ollama** for 100% offline, air-gapped operation with zero remote telemetry.

---

## License

MIT License — free and open-source for personal, educational, and commercial use. See [`LICENSE.md`](LICENSE.md) for details.
