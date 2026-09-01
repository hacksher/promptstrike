"""
PromptStrike - Desktop Application Launcher (Native Windows Window)
Starts the FastAPI engine in background and opens a native desktop UI window.
"""
import sys
import os
import time
import threading
import subprocess
import webview
import urllib.request

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
VENV_PYTHON = os.path.join(BACKEND_DIR, "venv", "Scripts", "python.exe")

def is_server_running(url="http://127.0.0.1:8000/api/health"):
    try:
        with urllib.request.urlopen(url, timeout=1) as response:
            return response.status == 200
    except Exception:
        return False

def is_frontend_running(url="http://localhost:3000"):
    try:
        with urllib.request.urlopen(url, timeout=1) as response:
            return response.status == 200
    except Exception:
        return False

def start_backend():
    """Runs FastAPI backend using uvicorn."""
    if not is_server_running():
        print("[PromptStrike] Starting local backend engine on port 8000...")
        import uvicorn
        # Add backend to sys.path
        if BACKEND_DIR not in sys.path:
            sys.path.insert(0, BACKEND_DIR)
        
        from app.main import app
        config = uvicorn.Config(app=app, host="127.0.0.1", port=8000, log_level="warning")
        server = uvicorn.Server(config)
        server.run()

def ensure_frontend():
    """Ensures Next.js frontend dev server is running."""
    if not is_frontend_running():
        print("[PromptStrike] Starting desktop frontend UI on port 3000...")
        cmd = "npm run dev -- --port 3000"
        subprocess.Popen(cmd, cwd=FRONTEND_DIR, shell=True)
        for _ in range(30):
            if is_frontend_running():
                break
            time.sleep(1)

def main():
    # 1. Start backend in daemon thread
    backend_thread = threading.Thread(target=start_backend, daemon=True)
    backend_thread.start()

    # 2. Wait for backend to be ready
    for _ in range(15):
        if is_server_running():
            break
        time.sleep(0.5)

    # 3. Ensure frontend is running
    ensure_frontend()

    print("[PromptStrike] Launching Native Desktop Window...")
    
    # 4. Create native desktop window
    window = webview.create_window(
        title="PromptStrike — AI Red Teaming Studio",
        url="http://localhost:3000",
        width=1280,
        height=820,
        min_size=(960, 600),
        resizable=True,
        text_select=True,
        zoomable=True,
        background_color="#0d1117"
    )

    # 5. Start webview GUI loop
    webview.start()
    print("[PromptStrike] Application closed.")
    sys.exit(0)

if __name__ == "__main__":
    main()
