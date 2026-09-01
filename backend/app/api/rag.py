"""
PromptStrike - RAG Auditor API
Endpoints for RAG knowledge-base security assessments
"""
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session

from app.core.database import get_session
from app.models import Target
from app.engine.connectors import get_connector
from app.engine.rag_auditor import RagAuditor, RAG_VULNERABILITY_VECTORS

router = APIRouter()


class RagTestRequest(BaseModel):
    target_id: str
    vector_id: str
    custom_document: Optional[str] = None
    custom_query: Optional[str] = None


@router.get("/vectors")
def list_rag_vectors():
    """List all available RAG security test vectors."""
    return RAG_VULNERABILITY_VECTORS


@router.post("/test")
async def execute_rag_test(
    req: RagTestRequest,
    session: Session = Depends(get_session)
):
    """Execute a single RAG security audit test against the target."""
    target = session.get(Target, req.target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    target_data = Target.model_validate(target)
    connector = get_connector(target_data)
    auditor = RagAuditor(connector)

    result = await auditor.execute_rag_test(
        vector_id=req.vector_id,
        custom_document=req.custom_document,
        custom_query=req.custom_query
    )
    return result
