from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.schemas.course import CourseOut

class StudySessionBase(BaseModel):
    course_id: int
    scheduled_start: datetime
    scheduled_end: datetime

class StudySessionCreate(StudySessionBase):
    notes: Optional[str] = None

class StudySessionUpdate(BaseModel):
    scheduled_start: Optional[datetime] = None
    scheduled_end: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    completed: Optional[bool] = None
    notes: Optional[str] = None

class StudySessionOut(StudySessionBase):
    id: int
    user_id: int
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    completed: bool
    notes: Optional[str] = None
    created_at: datetime
    course: Optional[CourseOut] = None

    class Config:
        from_attributes = True