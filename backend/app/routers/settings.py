"""LLM settings CRUD and connection test."""
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from ..models import LLMSettings, LLMTestResult
from ..config import get_embedding_settings, get_llm_settings, save_embedding_settings, save_llm_settings
from ..llm.client import LLMClient
from ..retrieval.dense_search import clear_dense_model_cache, download_dense_model, test_dense_model

router = APIRouter(prefix="/api/settings", tags=["settings"])


class EmbeddingSettings(BaseModel):
    enabled: bool = True
    source: str = "huggingface"
    model: str = "BAAI/bge-m3"
    local_path: str = ""
    batch_size: int = 16


class EmbeddingDownloadRequest(BaseModel):
    model: str = "BAAI/bge-m3"


@router.get("/llm")
async def get_settings():
    cfg = get_llm_settings()
    # Mask API key
    if cfg.get("api_key"):
        cfg["api_key"] = cfg["api_key"][:8] + "***"
    return cfg


@router.post("/llm")
async def save_settings(settings: LLMSettings):
    save_llm_settings(settings.model_dump())
    return {"status": "saved"}


@router.post("/llm/test")
async def test_settings(settings: LLMSettings):
    try:
        client = LLMClient(
            endpoint=settings.endpoint,
            api_key=settings.api_key,
            model=settings.model,
            max_tokens=50,
            temperature=0.1,
        )
        result = client.chat([{"role": "user", "content": "Say 'Connection OK'"}], stream=False)
        return LLMTestResult(success=True, message=f"Connection successful: {result[:50]}", model=settings.model)
    except Exception as e:
        return LLMTestResult(success=False, message=f"Connection failed: {e}", model=settings.model)


@router.get("/embedding")
async def get_embedding():
    return get_embedding_settings()


@router.post("/embedding")
async def save_embedding(settings: EmbeddingSettings):
    payload = settings.model_dump()
    if payload["source"] not in {"huggingface", "local"}:
        raise HTTPException(400, "Embedding source must be 'huggingface' or 'local'")
    if payload["batch_size"] < 1:
        raise HTTPException(400, "Batch size must be at least 1")
    save_embedding_settings(payload)
    clear_dense_model_cache()
    return get_embedding_settings()


@router.post("/embedding/test")
async def test_embedding(settings: EmbeddingSettings):
    return test_dense_model(settings.model_dump())


@router.post("/embedding/download")
async def download_embedding(req: EmbeddingDownloadRequest):
    model_name = req.model.strip()
    if not model_name:
        raise HTTPException(400, "Embedding model name is required")
    result = download_dense_model(model_name)
    if result.get("ok"):
        current = get_embedding_settings()
        current.update({"enabled": True, "source": "huggingface", "model": model_name})
        save_embedding_settings(current)
    return result
