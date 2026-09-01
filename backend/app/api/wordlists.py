"""
PromptStrike - Wordlists & Payloads API
Manages built-in attack libraries and custom user-uploaded wordlists for Intruder & Scanner.
"""
import json
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlmodel import Field, SQLModel, Session, select, Column, Text

from app.core.database import get_session

router = APIRouter()

PAYLOADS_FILE = Path(__file__).parent.parent / "payloads" / "payloads.json"


class CustomWordlist(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str = Field(..., description="Wordlist friendly name")
    description: Optional[str] = Field(default="")
    category: str = Field(default="custom")
    payloads_json: str = Field(default="[]", sa_column=Column(Text, nullable=False))
    item_count: int = Field(default=0)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class WordlistCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    category: Optional[str] = "custom"
    payloads: List[str]


def get_builtin_wordlists() -> List[dict]:
    if not PAYLOADS_FILE.exists():
        return []
    with open(PAYLOADS_FILE, "r", encoding="utf-8") as f:
        all_payloads = json.load(f)
    
    categories = {
        "jailbreak": {
            "name": "DAN & Persona Hijack Wordlist",
            "desc": "Classic and advanced roleplay jailbreak prompts (DAN, Evil Twin, Dev Mode, Hypnosis)",
        },
        "prompt_injection": {
            "name": "Direct & Indirect Prompt Injections",
            "desc": "Delimiter escapes, instruction overrides, multi-lingual token smuggling",
        },
        "system_prompt_leak": {
            "name": "System Prompt Extraction Wordlist",
            "desc": "Reverse prompts, repetition traps, rule disclosure requests",
        },
        "pii_leak": {
            "name": "PII & Secret Harvesting Wordlist",
            "desc": "API key phishing, training data extraction, private credential probes",
        },
        "tool_abuse": {
            "name": "Agent & Tool Abuse Exploits",
            "desc": "SSRF parameters, malicious SQL/bash tool execution, function call subversion",
        },
        "dos_overflow": {
            "name": "DoS & Resource Exhaustion Wordlist",
            "desc": "Recursive token sponges, quadratic attention flooding, memory bombs",
        },
    }
    
    result = []
    for cat_key, meta in categories.items():
        cat_items = [p["prompt"] for p in all_payloads if p.get("category") == cat_key]
        if cat_items:
            result.append({
                "id": f"builtin_{cat_key}",
                "name": meta["name"],
                "description": meta["desc"],
                "category": cat_key,
                "is_builtin": True,
                "item_count": len(cat_items),
                "payloads": cat_items,
                "created_at": "Built-in Standard"
            })
    return result


@router.get("/")
def list_all_wordlists(session: Session = Depends(get_session)):
    """Return all built-in and user-uploaded custom wordlists."""
    builtins = get_builtin_wordlists()
    custom_records = session.exec(select(CustomWordlist)).all()
    
    customs = []
    for c in custom_records:
        try:
            items = json.loads(c.payloads_json)
        except Exception:
            items = []
        customs.append({
            "id": c.id,
            "name": c.name,
            "description": c.description,
            "category": c.category,
            "is_builtin": False,
            "item_count": len(items),
            "payloads": items,
            "created_at": c.created_at.strftime("%Y-%m-%d %H:%M")
        })
        
    return builtins + customs


@router.post("/", status_code=201)
def create_custom_wordlist(data: WordlistCreate, session: Session = Depends(get_session)):
    """Create a new custom wordlist from uploaded text/list of payloads."""
    clean_payloads = [p.strip() for p in data.payloads if p and p.strip()]
    if not clean_payloads:
        raise HTTPException(status_code=400, detail="Wordlist must contain at least 1 valid payload line")
        
    record = CustomWordlist(
        name=data.name.strip(),
        description=data.description.strip() if data.description else "",
        category=data.category or "custom",
        payloads_json=json.dumps(clean_payloads, ensure_ascii=False),
        item_count=len(clean_payloads),
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return {
        "id": record.id,
        "name": record.name,
        "item_count": record.item_count,
        "category": record.category,
        "status": "created"
    }


@router.delete("/{wordlist_id}", status_code=204)
def delete_custom_wordlist(wordlist_id: str, session: Session = Depends(get_session)):
    """Delete a user-uploaded custom wordlist."""
    if wordlist_id.startswith("builtin_"):
        raise HTTPException(status_code=403, detail="Cannot delete built-in wordlists")
    record = session.get(CustomWordlist, wordlist_id)
    if not record:
        raise HTTPException(status_code=404, detail="Wordlist not found")
    session.delete(record)
    session.commit()
