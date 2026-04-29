import os
import yaml
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
INDEXES_DIR = DATA_DIR / "indexes"
CONFIG_DIR = DATA_DIR / "config"

for d in [UPLOADS_DIR, INDEXES_DIR, CONFIG_DIR]:
    d.mkdir(parents=True, exist_ok=True)

load_dotenv(CONFIG_DIR / ".env")

CONFIG_PATH = CONFIG_DIR / "config.yaml"

DEFAULT_EMBEDDING_MODEL = "BAAI/bge-m3"


def load_config() -> dict:
    if CONFIG_PATH.exists():
        with open(CONFIG_PATH) as f:
            return yaml.safe_load(f) or {}
    return {}


def save_config(cfg: dict):
    with open(CONFIG_PATH, "w") as f:
        yaml.dump(cfg, f, default_flow_style=False)


def get_llm_settings() -> dict:
    cfg = load_config()
    return cfg.get("llm", {
        "provider": "openai",
        "endpoint": os.getenv("LLM_ENDPOINT", "https://api.openai.com/v1"),
        "api_key": os.getenv("LLM_API_KEY", ""),
        "model": os.getenv("LLM_MODEL", "gpt-4o-mini"),
        "max_tokens": 2048,
        "temperature": 0.3,
    })


def save_llm_settings(settings: dict):
    cfg = load_config()
    cfg["llm"] = settings
    save_config(cfg)


def get_embedding_settings() -> dict:
    cfg = load_config()
    embedding_cfg = cfg.get("embedding", {})
    return {
        "enabled": embedding_cfg.get("enabled", os.getenv("MANEDA_DENSE_EMBEDDING", "true").lower() == "true"),
        "model": embedding_cfg.get("model", os.getenv("MANEDA_EMBEDDING_MODEL", DEFAULT_EMBEDDING_MODEL)),
        "local_path": embedding_cfg.get("local_path", os.getenv("MANEDA_EMBEDDING_LOCAL_PATH", "")),
        "source": embedding_cfg.get("source", os.getenv("MANEDA_EMBEDDING_SOURCE", "huggingface")),
        "batch_size": int(embedding_cfg.get("batch_size", os.getenv("MANEDA_EMBEDDING_BATCH_SIZE", "16"))),
    }


def save_embedding_settings(settings: dict):
    cfg = load_config()
    current = get_embedding_settings()
    current.update(settings)
    cfg["embedding"] = current
    save_config(cfg)
