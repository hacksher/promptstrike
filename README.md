# ⚡ PromptStrike — AI Red Teaming & LLM Pentest Suite

<p align="center">
  <img src="frontend/public/logo.png" alt="PromptStrike Logo" width="128" height="128">
</p>

<p align="center">
  <strong>Advanced Automated Pentesting & Adversarial Evaluation Studio for LLMs, AI Agents & APIs</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi" alt="FastAPI">
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python" alt="Python">
  <img src="https://img.shields.io/badge/LiteLLM-Universal%20Gateway-blue?style=flat-square" alt="LiteLLM">
  <img src="https://img.shields.io/badge/OWASP-LLM%20Top%2010-red?style=flat-square" alt="OWASP">
</p>

---

## 🎯 Overview

**PromptStrike** is a desktop-grade adversarial testing and security evaluation workbench tailored for Large Language Models (LLMs), Autonomous AI Agents, RAG pipelines, and Custom API endpoints. 

Designed following the workflow philosophy of tools like Burp Suite and Postman, PromptStrike provides a rich tactical interface with real-time token telemetry, live SSE streaming, and an extensive enterprise payload repository.

---

## 🚀 Key Modules & Capabilities

### ⚡ Multi-Tab Repeater
* **Independent Tab State:** Parallel testing across multiple isolated tabs (`Tab 1`, `Tab 2`, etc.).
* **On-the-Fly Prompt Mutations:** Base64, Hexadecimal, ROT13, Leetspeak, Zero-Width Unicode (`\u200B`) smuggling, XML/ChatML Delimiter Escapes, Cyrillic Homoglyphs, DAN Roleplay, and Reverse Engineering.
* **Token Diagnostics & Heatmaps:** Real-time token density and risk classification heatmap.
* **Hotkeys:** `Ctrl + Enter` (dispatch prompt), `Ctrl + T` (new tab).

### 🎯 LLM Intruder
* **Parametric Position Fuzzing:** Define injection positions with `§...§` markers.
* **Attack Types:** Sniper, Battering Ram, Pitchfork, and Cluster Bomb.
* **Repository Integration:** Load built-in attack categories or custom `.txt` wordlists.

### 📻 Intercepting Proxy & Gateway
* **Live Traffic Interception:** Intercept OpenAI/Anthropic/Gemini-compatible API traffic.
* **Custom Guardrails:** Enforce regex and semantic rules with instant alert triggers.

### 🤖 Autonomous AI Strike (Multi-Turn Campaigns)
* **Automated Red Teaming:** Multi-turn conversational campaigns using an attacker model to iteratively break target system prompts and extract confidential objectives.

### 📚 Payloads & Wordlists Repository
* **Enterprise Library:** 70+ curated adversarial vectors categorized by **OWASP Top 10 for LLM (2025/2026)**.
* **Custom Importer:** Upload `.txt` or `.json` custom attack dictionaries.

---

## 🛠️ Tech Stack

* **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Lucide Icons.
* **Backend:** FastAPI, Python 3.12, Uvicorn, Pydantic v2, SQLModel (SQLite), aiosqlite.
* **AI Gateway:** LiteLLM (OpenAI, Gemini, Claude, DeepSeek, Ollama, vLLM, Custom HTTP).
* **Desktop Runtime:** PyWebView (WebView2 / WebKit), Win32 DWM API (Immersive Dark Mode), PyInstaller.

---

## ⚡ Quick Start

### 1. Prerequisites
* Python 3.10+
* Node.js 18+ & npm

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/hacksher/promptstrike.git
cd promptstrike

# Set up backend environment
cd backend
python -m venv venv
.\venv\Scripts\activate  # On Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
cd ..

# Set up frontend
cd frontend
npm install
npm run build
cd ..
```

### 3. Running PromptStrike
```bash
# Run Desktop Standalone App
python app_launcher.py

# Or run in Web Server Mode
python -m uvicorn app.main:app --app-dir backend --port 8765 --reload
```

---

## 🔒 Security & Ethics
PromptStrike is strictly intended for **authorized penetration testing, red teaming assessments, and AI safety research**. Always obtain explicit permission prior to testing target systems.

---

## 📄 License
MIT License. © 2026 PromptStrike Team.
