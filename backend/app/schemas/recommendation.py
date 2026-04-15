from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class RecommendationBase(BaseModel):
    type: str
    content: str

class RecommendationCreate(RecommendationBase):
    user_id: int

class RecommendationOut(RecommendationBase):
    id: int
    user_id: int
    generated_at: datetime
    is_read: bool
    feedback: Optional[str] = None

    class Config:
        from_attributes = True

class RecommendationFeedback(BaseModel):
    feedback: str  # "useful" or "not_useful"

class RecommendationUpdate(BaseModel):
    is_read: Optional[bool] = None
    feedback: Optional[str] = None