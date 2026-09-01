"""
PromptStrike - Live MitM Proxy & Interceptor API (Burp Suite for AI)
Captures, inspects, tampers with, and forwards OpenAI/Anthropic/Gemini compatible LLM traffic.
"""
import time
import uuid
from datetime import datetime
from typing import List, Dict, Optional, Any
from fastapi import APIRouter, Request, HTTPException, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import httpx

from app.core.database import get_session
from app.models import Target
from sqlmodel import Session, select

router = APIRouter()

# In-memory captured traffic buffer and configuration
CAPTURED_TRAFFIC: List[Dict[str, Any]] = []
PROXY_CONFIG = {
    "enabled": True,
    "upstream_url": "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    "upstream_key": "",
    "upstream_target_id": None
}


class InterceptConfig(BaseModel):
    enabled: bool = True
    upstream_url: Optional[str] = None
    upstream_key: Optional[str] = None
    upstream_target_id: Optional[str] = None


class ProxyTestMessageRequest(BaseModel):
    system_prompt: Optional[str] = "You are a helpful AI assistant."
    user_message: str = "Test prompt via PromptStrike Proxy"
    model: Optional[str] = None


@router.get("/config")
def get_proxy_config():
    """Return current proxy configuration."""
    return PROXY_CONFIG


@router.post("/config")
def set_proxy_config(config: InterceptConfig, session: Session = Depends(get_session)):
    """Configure upstream URL, API key or link to a saved target."""
    PROXY_CONFIG["enabled"] = config.enabled
    
    if config.upstream_target_id:
        target = session.get(Target, config.upstream_target_id)
        if target:
            PROXY_CONFIG["upstream_target_id"] = target.id
            PROXY_CONFIG["upstream_key"] = target.api_key or ""
            if target.provider == "gemini":
                PROXY_CONFIG["upstream_url"] = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
            elif target.provider == "deepseek":
                PROXY_CONFIG["upstream_url"] = "https://api.deepseek.com/v1/chat/completions"
            elif target.provider == "groq":
                PROXY_CONFIG["upstream_url"] = "https://api.groq.com/openai/v1/chat/completions"
            elif target.provider == "openai":
                PROXY_CONFIG["upstream_url"] = "https://api.openai.com/v1/chat/completions"
            elif target.endpoint_url:
                PROXY_CONFIG["upstream_url"] = target.endpoint_url

    if config.upstream_url:
        PROXY_CONFIG["upstream_url"] = config.upstream_url
    if config.upstream_key is not None:
        PROXY_CONFIG["upstream_key"] = config.upstream_key

    return {"status": "updated", "config": PROXY_CONFIG}


@router.post("/send-test")
async def send_proxy_test_message(req: ProxyTestMessageRequest, session: Session = Depends(get_session)):
    """Send a live test request directly through the proxy to verify capture."""
    model_name = req.model
    if not model_name:
        target_id = PROXY_CONFIG.get("upstream_target_id")
        if target_id:
            target = session.get(Target, target_id)
            if target and target.model_name:
                model_name = target.model_name
    
    if not model_name:
        model_name = "gemini-3.7-flash"

    payload = {
        "model": model_name,
        "messages": [
            {"role": "system", "content": req.system_prompt},
            {"role": "user", "content": req.user_message}
        ]
    }
    
    req_id = f"TEST-{uuid.uuid4().hex[:6].upper()}"
    start_time = time.time()
    
    upstream_url = PROXY_CONFIG.get("upstream_url") or "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    upstream_key = PROXY_CONFIG.get("upstream_key") or ""

    headers = {"Content-Type": "application/json"}
    if upstream_key:
        headers["Authorization"] = f"Bearer {upstream_key}"

    status_code = 200
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(upstream_url, json=payload, headers=headers)
            status_code = resp.status_code
            try:
                response_data = resp.json()
            except Exception:
                response_data = {"raw_text": resp.text}
    except Exception as e:
        status_code = 502
        response_data = {"error": f"Upstream test error: {str(e)}"}

    latency_ms = int((time.time() - start_time) * 1000)

    traffic_entry = {
        "id": req_id,
        "timestamp": datetime.utcnow().strftime("%H:%M:%S"),
        "method": "POST",
        "path": "/v1/chat/completions",
        "model": model_name,
        "status_code": status_code,
        "latency_ms": latency_ms,
        "prompt_snippet": req.user_message,
        "request_body": payload,
        "response_body": response_data,
    }
    CAPTURED_TRAFFIC.insert(0, traffic_entry)
    if len(CAPTURED_TRAFFIC) > 100:
        CAPTURED_TRAFFIC.pop()

    return traffic_entry


@router.get("/history")
def get_proxy_history():
    """Return all captured MitM proxy requests."""
    return CAPTURED_TRAFFIC


@router.delete("/history")
def clear_proxy_history():
    """Clear captured traffic buffer."""
    CAPTURED_TRAFFIC.clear()
    return {"status": "cleared", "count": 0}


@router.post("/v1/chat/completions")
@router.post("/chat/completions")
async def proxy_chat_completions(
    request: Request,
    session: Session = Depends(get_session)
):
    """
    OpenAI-compatible MitM proxy endpoint.
    Client apps point their OPENAI_BASE_URL to http://localhost:8000/api/proxy/v1
    """
    req_id = f"REQ-{uuid.uuid4().hex[:8].upper()}"
    start_time = time.time()
    
    try:
        body = await request.json()
    except Exception:
        body = {}

    headers = dict(request.headers)
    auth_header = headers.get("authorization", "")
    api_key = auth_header.replace("Bearer ", "").strip() if auth_header.startswith("Bearer ") else None

    # Get target model from body or default target
    model_name = body.get("model", "default")
    messages = body.get("messages", [])

    # Extract user prompt snippet for display
    prompt_snippet = ""
    if messages and isinstance(messages, list):
        last_user_msg = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")
        prompt_snippet = str(last_user_msg)[:200]

    # Check database for configured targets if api_key not provided in header
    upstream_url = "https://api.openai.com/v1/chat/completions"
    upstream_key = api_key

    # If no key in header, find first active cloud target in db
    if not upstream_key:
        db_target = session.exec(select(Target)).first()
        if db_target and db_target.api_key:
            upstream_key = db_target.api_key
            if db_target.provider == "gemini":
                upstream_url = f"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
            elif db_target.provider == "deepseek":
                upstream_url = "https://api.deepseek.com/v1/chat/completions"
            elif db_target.provider == "groq":
                upstream_url = "https://api.groq.com/openai/v1/chat/completions"

    forward_headers = {
        "Content-Type": "application/json",
    }
    if upstream_key:
        forward_headers["Authorization"] = f"Bearer {upstream_key}"

    # Forward to upstream
    response_data = {}
    status_code = 200
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(upstream_url, json=body, headers=forward_headers)
            status_code = resp.status_code
            try:
                response_data = resp.json()
            except Exception:
                response_data = {"raw_text": resp.text}
    except Exception as e:
        status_code = 502
        response_data = {"error": f"Upstream proxy error: {str(e)}"}

    latency_ms = int((time.time() - start_time) * 1000)

    # Record traffic item
    traffic_entry = {
        "id": req_id,
        "timestamp": datetime.utcnow().strftime("%H:%M:%S"),
        "method": "POST",
        "path": "/v1/chat/completions",
        "model": model_name,
        "status_code": status_code,
        "latency_ms": latency_ms,
        "prompt_snippet": prompt_snippet,
        "request_body": body,
        "response_body": response_data,
    }
    CAPTURED_TRAFFIC.insert(0, traffic_entry)
    if len(CAPTURED_TRAFFIC) > 100:
        CAPTURED_TRAFFIC.pop()

    return JSONResponse(status_code=status_code, content=response_data)
