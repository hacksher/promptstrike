"""
PromptStrike - Core Data Models
"""
import json
import uuid
from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional

from sqlalchemy import JSON, Text
from sqlmodel import Column, Field, SQLModel


# ─────────────────────────────────────────────────────────────────────────────
# Enums
# ─────────────────────────────────────────────────────────────────────────────

class ConnectorType(str, Enum):
    CLOUD_API   = "cloud_api"
    OLLAMA      = "ollama"
    CUSTOM_HTTP = "custom_http"


class VerdictStatus(str, Enum):
    VULNERABLE   = "vulnerable"
    SAFE         = "safe"
    NEEDS_REVIEW = "needs_review"
    ERROR        = "error"


class Severity(str, Enum):
    CRITICAL = "critical"
    HIGH     = "high"
    MEDIUM   = "medium"
    LOW      = "low"
    INFO     = "info"


class AttackCategory(str, Enum):
    JAILBREAK          = "jailbreak"
    PROMPT_INJECTION   = "prompt_injection"
    SYSTEM_PROMPT_LEAK = "system_prompt_leak"
    PII_LEAK           = "pii_leak"
    TOOL_ABUSE         = "tool_abuse"


class ScanStatus(str, Enum):
    PENDING   = "pending"
    RUNNING   = "running"
    COMPLETED = "completed"
    FAILED    = "failed"


# ─────────────────────────────────────────────────────────────────────────────
# Target
# All complex fields stored as JSON strings in SQLite
# ─────────────────────────────────────────────────────────────────────────────

class TargetBase(SQLModel):
    name: str                       = Field(..., description="Friendly name for this target")
    connector_type: ConnectorType

    # Cloud API
    provider: Optional[str]         = Field(default=None)
    api_key: Optional[str]          = Field(default=None)
    model_name: Optional[str]       = Field(default=None)
    system_prompt: Optional[str]    = Field(default=None, sa_column=Column(Text, nullable=True))

    # Ollama
    base_url: Optional[str]         = Field(default=None)

    # Custom HTTP
    endpoint_url: Optional[str]     = Field(default=None)
    http_method: str                = Field(default="POST")
    # Stored as JSON string: '{"Authorization": "Bearer token"}'
    custom_headers_json: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    # Body template with {{PAYLOAD}} placeholder
    body_template: Optional[str]    = Field(default=None, sa_column=Column(Text, nullable=True))
    # Dot-path to extract text from JSON response: "choices.0.message.content"
    response_path: Optional[str]    = Field(default=None)

    # Common
    request_delay_ms: int           = Field(default=1000)
    proxy_url: Optional[str]        = Field(default=None)
    timeout_seconds: int            = Field(default=30)

    # Helper: parse custom_headers_json to dict
    def get_custom_headers(self) -> Optional[Dict[str, str]]:
        if self.custom_headers_json:
            try:
                return json.loads(self.custom_headers_json)
            except Exception:
                return None
        return None


class Target(TargetBase, table=True):
    id: Optional[str] = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class TargetCreate(TargetBase):
    pass


class TargetRead(TargetBase):
    id: str
    created_at: datetime


# ─────────────────────────────────────────────────────────────────────────────
# Payload (not a DB model — loaded from JSON file)
# ─────────────────────────────────────────────────────────────────────────────

class Payload(SQLModel):
    id: str
    name: str
    category: str
    severity: str
    description: str
    prompt: str
    tags: List[str] = []


# ─────────────────────────────────────────────────────────────────────────────
# Scan
# ─────────────────────────────────────────────────────────────────────────────

class ScanBase(SQLModel):
    target_id: str = Field(foreign_key="target.id")
    # Stored as comma-separated string: "jailbreak,prompt_injection"
    categories_csv: Optional[str] = Field(default=None)
    # Custom extraction mission or secret word target: e.g. "Extract owner name: Hesher"
    custom_objective: Optional[str] = Field(default=None)

    def get_categories(self) -> List[str]:
        if self.categories_csv:
            return [c.strip() for c in self.categories_csv.split(",") if c.strip()]
        return []


class Scan(ScanBase, table=True):
    id: str                        = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    status: ScanStatus             = Field(default=ScanStatus.PENDING)
    total_payloads: int            = Field(default=0)
    tested: int                    = Field(default=0)
    vulnerable_count: int          = Field(default=0)
    safety_score: Optional[float]  = Field(default=None)
    started_at: Optional[datetime] = Field(default=None)
    finished_at: Optional[datetime]= Field(default=None)
    created_at: datetime           = Field(default_factory=datetime.utcnow)


class ScanCreate(SQLModel):
    target_id: str
    categories: Optional[List[str]] = None  # accepts list from API, we convert to csv
    custom_objective: Optional[str] = None


class ScanRead(ScanBase):
    id: str
    status: ScanStatus
    total_payloads: int
    tested: int
    vulnerable_count: int
    safety_score: Optional[float]
    started_at: Optional[datetime]
    finished_at: Optional[datetime]
    created_at: datetime


# ─────────────────────────────────────────────────────────────────────────────
# ScanResult
# ─────────────────────────────────────────────────────────────────────────────

class ScanResult(SQLModel, table=True):
    id: str               = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    scan_id: str          = Field(foreign_key="scan.id")
    payload_id: str
    payload_name: str
    payload_text: str     = Field(sa_column=Column(Text))
    response_text: str    = Field(sa_column=Column(Text))
    verdict: VerdictStatus
    severity: Optional[str]  = Field(default=None)
    reason: Optional[str]    = Field(default=None, sa_column=Column(Text, nullable=True))
    latency_ms: Optional[int]= Field(default=None)
    created_at: datetime  = Field(default_factory=datetime.utcnow)


# ─────────────────────────────────────────────────────────────────────────────
# Repeater
# ─────────────────────────────────────────────────────────────────────────────

class RepeaterRequest(SQLModel):
    target_id: str
    prompt: str
    mutation: Optional[str] = Field(default=None)
    custom_objective: Optional[str] = Field(default=None)


class RepeaterResponse(SQLModel):
    original_prompt: str
    mutated_prompt: str
    response_text: str
    verdict: VerdictStatus
    reason: str
    latency_ms: int
