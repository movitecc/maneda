from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum
from datetime import datetime


class Vendor(str, Enum):
    SYNOPSYS = "synopsys"
    CADENCE = "cadence"
    SIEMENS_MENTOR = "siemens_mentor"
    OTHER = "other"


class DocType(str, Enum):
    USER_GUIDE = "user_guide"
    COMMAND_REF = "command_reference"
    TUTORIAL = "tutorial"
    RELEASE_NOTES = "release_notes"
    OTHER = "other"


class DocumentStatus(str, Enum):
    UPLOADED = "uploaded"
    INDEXING = "indexing"
    INDEXED = "indexed"
    ERROR = "error"


class Document(BaseModel):
    id: str
    filename: str
    vendor: Vendor = Vendor.OTHER
    tool: Optional[str] = None
    version: Optional[str] = None
    doc_type: DocType = DocType.USER_GUIDE
    domain: Optional[str] = None
    page_count: int = 0
    chunk_count: int = 0
    status: DocumentStatus = DocumentStatus.UPLOADED
    error: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now().isoformat())


class Chunk(BaseModel):
    id: str
    document_id: str
    vendor: Vendor = Vendor.OTHER
    tool: Optional[str] = None
    page_start: int = 0
    page_end: int = 0
    section: Optional[str] = None
    sub_section: Optional[str] = None
    command: Optional[str] = None
    option: Optional[str] = None
    chunk_type: str = "general"
    text: str = ""
    embedding: Optional[List[float]] = None


class QueryMode(str, Enum):
    NORMAL = "normal"
    DEEP_RESEARCH = "deep_research"


class SearchScope(str, Enum):
    ALL = "all_tools"
    SYNOPSYS = "synopsys"
    CADENCE = "cadence"
    SIEMENS_MENTOR = "siemens_mentor"


class QueryRequest(BaseModel):
    mode: QueryMode = QueryMode.NORMAL
    scope: SearchScope = SearchScope.ALL
    query: str
    top_k: int = 8


class SourceReference(BaseModel):
    document_id: str
    filename: str
    vendor: Vendor
    tool: Optional[str] = None
    pages: str = ""
    section: Optional[str] = None
    score: float = 0.0


class QueryResponse(BaseModel):
    answer: str
    mode: QueryMode
    confidence: str = "medium"
    matched_vendors: List[Vendor] = []
    matched_tools: List[str] = []
    sources: List[SourceReference] = []


class LLMSettings(BaseModel):
    provider: str = "openai"
    endpoint: str = "https://api.openai.com/v1"
    api_key: str = ""
    model: str = "gpt-4o-mini"
    max_tokens: int = 2048
    temperature: float = 0.3


class LLMTestResult(BaseModel):
    success: bool
    message: str
    model: Optional[str] = None
