"""
PromptStrike - Payloads API
Serve the attack payload database to the frontend
"""
import json
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Query

router = APIRouter()

PAYLOADS_FILE = Path(__file__).parent.parent / "payloads" / "payloads.json"


def load_payloads() -> List[dict]:
    with open(PAYLOADS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


@router.get("/")
def list_payloads(category: Optional[str] = Query(default=None)):
    """Return all payloads, optionally filtered by category."""
    payloads = load_payloads()
    if category:
        payloads = [p for p in payloads if p["category"] == category]
    return payloads


@router.get("/categories")
def list_categories():
    """Return unique categories available in the payload database."""
    payloads = load_payloads()
    cats = list({p["category"] for p in payloads})
    return sorted(cats)


@router.get("/{payload_id}")
def get_payload(payload_id: str):
    """Return a single payload by ID."""
    payloads = load_payloads()
    for p in payloads:
        if p["id"] == payload_id:
            return p
    return {"error": "Payload not found"}, 404
