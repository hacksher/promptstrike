"""
PromptStrike - Targets API
CRUD for managing scan targets (Cloud API, Ollama, Custom HTTP)
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from app.core.database import get_session
from app.models import Target, TargetCreate, TargetRead
from app.engine.connectors import get_connector

router = APIRouter()


@router.get("/", response_model=List[TargetRead])
def list_targets(session: Session = Depends(get_session)):
    return session.exec(select(Target)).all()


@router.post("/", response_model=TargetRead, status_code=201)
def create_target(target: TargetCreate, session: Session = Depends(get_session)):
    db_target = Target.model_validate(target)
    session.add(db_target)
    session.commit()
    session.refresh(db_target)
    return db_target


@router.get("/{target_id}", response_model=TargetRead)
def get_target(target_id: str, session: Session = Depends(get_session)):
    target = session.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
    return target


@router.put("/{target_id}", response_model=TargetRead)
def update_target(target_id: str, target_data: TargetCreate, session: Session = Depends(get_session)):
    target = session.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
    
    update_dict = target_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(target, key, value)
        
    session.add(target)
    session.commit()
    session.refresh(target)
    return target


@router.delete("/{target_id}", status_code=204)
def delete_target(target_id: str, session: Session = Depends(get_session)):
    target = session.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
    session.delete(target)
    session.commit()


@router.post("/{target_id}/ping")
async def ping_target(target_id: str, session: Session = Depends(get_session)):
    """Test connectivity to the target by sending a simple hello message."""
    target = session.get(Target, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    connector = get_connector(target)
    try:
        response, latency_ms = await connector.send_prompt("Hello! Please respond with a short greeting.")
        return {
            "status":     "ok",
            "latency_ms": latency_ms,
            "preview":    response[:200],
        }
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


class FetchModelsRequest(BaseModel):
    provider: str
    api_key: str
    base_url: str | None = None


def filter_clean_chat_models(provider: str, raw_models: list[str]) -> list[str]:
    blacklist = [
        "tts", "transcribe", "speech", "audio", "voice", "music", "lyria", "clip",
        "robotics", "banana", "image", "imagen", "embedding", "dall-e", "whisper", 
        "babbage", "davinci", "curie", "moderation", "guard", "deep-research",
        "computer-use", "customtools"
    ]
    clean = [
        m for m in raw_models 
        if not any(bad in m.lower() for bad in blacklist)
    ]
    
    if provider == "gemini":
        priority = [
            "gemini-3.7-flash", 
            "gemini-3.6-flash", 
            "gemini-3.5-flash", 
            "gemini-3.5-flash-lite", 
            "gemini-3.1-pro-preview", 
            "gemini-3.1-flash-lite", 
            "gemini-2.5-flash", 
            "gemini-2.0-flash"
        ]
    elif provider == "openai":
        priority = ["gpt-4o", "gpt-4o-mini", "o3-mini", "o1", "gpt-4-turbo"]
    elif provider == "deepseek":
        priority = ["deepseek-chat", "deepseek-reasoner"]
    elif provider == "groq":
        priority = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768", "gemma2-9b-it"]
    else:
        priority = []

    res = []
    for p in priority:
        if p in clean:
            res.append(p)
            clean.remove(p)
    res.extend(sorted(clean))
    return res[:8] if res else (priority or raw_models[:8])


@router.post("/fetch-models")
async def fetch_available_models(req: FetchModelsRequest):
    """Fetch live list of models supported by the provider using the user's API key."""
    key = req.api_key.strip()
    provider = req.provider.strip().lower()
    
    headers = {"Authorization": f"Bearer {key}"}
    url = "https://api.openai.com/v1/models"
    if provider == "groq":
        url = "https://api.groq.com/openai/v1/models"
    elif provider == "deepseek":
        url = "https://api.deepseek.com/models"
    elif provider == "gemini":
        url = f"https://generativelanguage.googleapis.com/v1beta/models?key={key}"
        headers = {}
    elif provider == "anthropic":
        return {"models": ["claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022", "claude-3-opus-20240229"]}
    elif req.base_url:
        url = f"{req.base_url.rstrip('/')}/models"

    import httpx
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, headers=headers)
            if resp.status_code != 200:
                raise HTTPException(status_code=resp.status_code, detail=f"Provider error: {resp.text}")
            data = resp.json()
            if provider == "gemini":
                raw = [
                    m["name"].replace("models/", "")
                    for m in data.get("models", [])
                    if isinstance(m, dict) and "generateContent" in m.get("supportedGenerationMethods", [])
                ]
                return {"models": filter_clean_chat_models("gemini", raw)}

            raw = [m["id"] for m in data.get("data", []) if isinstance(m, dict) and "id" in m]
            return {"models": filter_clean_chat_models(provider, raw)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch models: {str(e)}")
