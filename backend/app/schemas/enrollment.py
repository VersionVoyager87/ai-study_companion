from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.models.enrollment import EnrollmentStatus

class EnrollmentBase(BaseModel):
    student_id: int
    course_id: int
    status: EnrollmentStatus = EnrollmentStatus.ENROLLED

class EnrollmentCreate(EnrollmentBase):
    pass

class EnrollmentOut(EnrollmentBase):
    id: int
    grade: Optional[str] = None
    enrolled_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True