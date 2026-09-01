"""
PromptStrike - Standalone Executable Launcher
Bundles FastAPI backend and UI into a single self-contained desktop app.
"""
import os
import sys
import time
import socket
import threading
import urllib.request
import webview

# Handle PyInstaller _MEIPASS path
if hasattr(sys, '_MEIPASS'):
    os.chdir(sys._MEIPASS)
    sys.path.insert(0, sys._MEIPASS)
    sys.path.insert(0, os.path.join(sys._MEIPASS, "backend"))
else:
    ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, os.path.join(ROOT_DIR, "backend"))

def is_ready(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "PromptStrikeLauncher"})
        with urllib.request.urlopen(req, timeout=1) as resp:
            return resp.status == 200
    except Exception:
        return False

def find_available_port(start_port=8765):
    for port in range(start_port, start_port + 20):
        # 1. Check if PromptStrike backend is already running on this port
        if is_ready(f"http://127.0.0.1:{port}/api/health"):
            return port, True
        # 2. Check if port is free to bind
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(("127.0.0.1", port))
                return port, False
        except OSError:
            continue
    return start_port, False

def start_server(port):
    try:
        import uvicorn
        from app.main import app
        config = uvicorn.Config(app=app, host="127.0.0.1", port=port, log_level="warning")
        server = uvicorn.Server(config)
        server.run()
    except Exception as e:
        print(f"[FATAL BACKEND ERROR]: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()

def get_app_hwnd():
    if not sys.platform.startswith("win"):
        return None
    import ctypes
    pid = os.getpid()
    hwnds = []
    
    def enum_cb(hwnd, lparam):
        if ctypes.windll.user32.IsWindowVisible(hwnd):
            window_pid = ctypes.c_ulong()
            ctypes.windll.user32.GetWindowThreadProcessId(hwnd, ctypes.byref(window_pid))
            if window_pid.value == pid:
                parent = ctypes.windll.user32.GetParent(hwnd)
                if not parent:
                    hwnds.append(hwnd)
        return True

    EnumWindowsProc = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
    ctypes.windll.user32.EnumWindows(EnumWindowsProc(enum_cb), 0)
    return hwnds[0] if hwnds else None

def apply_dark_title_bar(window):
    """Apply immersive Windows DWM dark mode, hide title text and remove window icon seamlessly on Windows."""
    if not sys.platform.startswith("win"):
        return
    for _ in range(25):
        time.sleep(0.15)
        try:
            import ctypes
            hwnd = get_app_hwnd()
            if hwnd:
                # 1. DWM Immersive Dark Mode
                val = ctypes.c_int(1)
                ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 20, ctypes.byref(val), ctypes.sizeof(val))
                ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 19, ctypes.byref(val), ctypes.sizeof(val))
                
                # 2. Windows 11 DWMWA_CAPTION_COLOR = 35 (#07090e -> BGR: 0x000E0907)
                caption_color = ctypes.c_int(0x000E0907)
                ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 35, ctypes.byref(caption_color), ctypes.sizeof(caption_color))
                
                # 3. Windows 11 DWMWA_BORDER_COLOR = 34 (#07090e -> BGR: 0x000E0907)
                border_color = ctypes.c_int(0x000E0907)
                ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 34, ctypes.byref(border_color), ctypes.sizeof(border_color))
                
                # 4. Windows 11 DWMWA_TEXT_COLOR = 36 (#07090e)
                text_color = ctypes.c_int(0x000E0907)
                ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 36, ctypes.byref(text_color), ctypes.sizeof(text_color))
                
                # 5. Remove title text completely
                ctypes.windll.user32.SetWindowTextW(hwnd, "")
                
                # 6. Set 100% transparent 1x1 icon handle for WM_SETICON (clean, no DLGMODAL 3D bevel artifacts)
                blank_icon = ctypes.windll.user32.CreateIcon(0, 1, 1, 1, 32, bytes(4), bytes(4))
                if blank_icon:
                    WM_SETICON = 0x0080
                    ctypes.windll.user32.SendMessageW(hwnd, WM_SETICON, 0, blank_icon)
                    ctypes.windll.user32.SendMessageW(hwnd, WM_SETICON, 1, blank_icon)
                
                # 7. Redraw frame smoothly
                SWP_FRAMECHANGED = 0x0020
                SWP_NOMOVE = 0x0002
                SWP_NOSIZE = 0x0001
                SWP_NOZORDER = 0x0004
                SWP_NOACTIVATE = 0x0010
                ctypes.windll.user32.SetWindowPos(hwnd, 0, 0, 0, 0, 0, SWP_FRAMECHANGED | SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE)
                break
        except Exception:
            pass

def main():
    # 1. Detect or bind port
    port, already_running = find_available_port(8765)
    
    if not already_running:
        server_thread = threading.Thread(target=start_server, args=(port,), daemon=True)
        server_thread.start()

        # 2. Wait up to 10 seconds for backend to be online
        for _ in range(40):
            if is_ready(f"http://127.0.0.1:{port}/api/health"):
                break
            time.sleep(0.25)

    # 3. Create native desktop window
    window = webview.create_window(
        title="PromptStrike",
        url=f"http://127.0.0.1:{port}",
        width=1280,
        height=820,
        min_size=(960, 600),
        resizable=True,
        text_select=True,
        zoomable=True,
        background_color="#07090e"
    )

    # 4. Start GUI event loop
    webview.start(apply_dark_title_bar, window)
    sys.exit(0)

if __name__ == "__main__":
    main()
