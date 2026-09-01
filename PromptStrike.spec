# -*- mode: python ; coding: utf-8 -*-
import os
import sys
from PyInstaller.utils.hooks import collect_data_files, collect_submodules

block_cipher = None

root_dir = os.path.abspath(SPECPATH)
backend_dir = os.path.join(root_dir, 'backend')
frontend_out = os.path.join(root_dir, 'frontend', 'out')

datas = [
    (os.path.join(backend_dir, 'app', 'payloads', 'payloads.json'), os.path.join('app', 'payloads')),
    (frontend_out, 'static'),
]

# Collect all data files for tiktoken and litellm
datas += collect_data_files('tiktoken')
datas += collect_data_files('tiktoken_ext')
datas += collect_data_files('litellm')

hiddenimports = [
    'uvicorn',
    'uvicorn.logging',
    'uvicorn.loops',
    'uvicorn.loops.auto',
    'uvicorn.protocols',
    'uvicorn.protocols.http',
    'uvicorn.protocols.http.auto',
    'uvicorn.protocols.websockets',
    'uvicorn.protocols.websockets.auto',
    'uvicorn.lifespan',
    'uvicorn.lifespan.on',
    'fastapi',
    'fastapi.staticfiles',
    'sqlmodel',
    'sqlalchemy.dialects.sqlite',
    'aiosqlite',
    'litellm',
    'jinja2',
    'webview',
    'pythonnet',
    'clr_loader',
    'pydantic',
    'pydantic_core',
    'pydantic_settings',
    'httpx',
    'tiktoken',
    'tiktoken_ext',
    'tiktoken_ext.openai_public',
]

hiddenimports += collect_submodules('tiktoken_ext')
hiddenimports += collect_submodules('litellm')

a = Analysis(
    ['app_launcher.py'],
    pathex=[root_dir, backend_dir],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='PromptStrike',
    icon=os.path.join(root_dir, 'app_icon.ico'),
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='PromptStrike',
)
