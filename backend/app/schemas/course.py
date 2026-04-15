from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from app.models.course import CourseStatus

class CourseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    code: Optional[str] = Field(None, max_length=20)
    description: Optional[str] = None
    instructor: Optional[str] = None
    credit_hours: Optional[int] = Field(3, ge=1, le=6)
    department: Optional[str] = None
    semester: Optional[str] = None
    color: Optional[str] = "#3B82F6"
    max_students: Optional[int] = Field(50, ge=1, le=500)

class CourseCreate(CourseBase):
    status: Optional[CourseStatus] = Field(default=CourseStatus.PUBLISHED)

class CourseUpdate(CourseBase):
    status: Optional[CourseStatus] = None
    is_active: Optional[bool] = None

class CourseOut(CourseBase):
    id: int
    user_id: int
    status: CourseStatus
    is_active: bool
    current_enrollment: int = 0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class CourseWithEnrollment(CourseOut):
    enrolled: bool = False
    enrollment_status: Optional[str] = None