use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, RunEvent};

// Global handle to the Python backend process
struct BackendProcess(Mutex<Option<Child>>);

/// Find the Python executable bundled with the app (or fall back to system Python 3.12)
fn find_python() -> PathBuf {
    // In production: look for bundled venv next to the exe
    let candidates = [
        // Relative to the app executable (bundled)
        "../backend/venv/Scripts/python.exe",
        "backend/venv/Scripts/python.exe",
        // System fallback
        "python",
        "python3",
        "py",
    ];
    for c in &candidates {
        let p = PathBuf::from(c);
        if p.exists() || c.starts_with("python") || c.starts_with("py") {
            return p;
        }
    }
    PathBuf::from("python")
}

/// Find the backend directory (containing app/main.py)
fn find_backend_dir(app: &AppHandle) -> PathBuf {
    let resource_dir = app.path().resource_dir().unwrap_or_default();
    let candidates = [
        resource_dir.join("backend"),
        PathBuf::from("../backend"),
        PathBuf::from("backend"),
    ];
    for c in candidates {
        if c.join("app").join("main.py").exists() {
            return c;
        }
    }
    // Fallback: assume we're running in dev mode from the project root
    PathBuf::from("../backend")
}

fn start_backend(app: &AppHandle) -> Option<Child> {
    let backend_dir = find_backend_dir(app);
    let python = find_python();

    println!("[PromptStrike] Starting backend: {} in {:?}", python.display(), backend_dir);

    let child = Command::new(&python)
        .args(["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"])
        .current_dir(&backend_dir)
        .spawn();

    match child {
        Ok(c) => {
            println!("[PromptStrike] Backend started (PID {})", c.id());
            Some(c)
        }
        Err(e) => {
            eprintln!("[PromptStrike] Failed to start backend: {}", e);
            None
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(BackendProcess(Mutex::new(None)))
        .setup(|app| {
            let handle = app.handle().clone();
            // Start the Python backend on app launch
            let child = start_backend(&handle);
            *app.state::<BackendProcess>().0.lock().unwrap() = child;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Tauri application")
        .run(|app, event| {
            // Kill the Python backend when the app window is closed
            if let RunEvent::ExitRequested { .. } = event {
                if let Some(mut child) = app.state::<BackendProcess>().0.lock().unwrap().take() {
                    println!("[PromptStrike] Stopping backend (PID {})…", child.id());
                    let _ = child.kill();
                }
            }
        });
}
