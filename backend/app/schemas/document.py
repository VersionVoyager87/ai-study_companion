from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

class DocumentBase(BaseModel):
    filename: str

class DocumentCreate(BaseModel):
    course_id: int

class DocumentOut(DocumentBase):
    id: int
    user_id: int
    course_id: int
    file_path: str
    summary: Optional[str] = None
    keywords: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class DocumentSummary(BaseModel):
    summary: str
    keywords: List[str]