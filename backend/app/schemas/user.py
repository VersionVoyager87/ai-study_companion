from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from app.models.user import UserRole, LearningStyle

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    learning_style: Optional[LearningStyle] = LearningStyle.READING

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)
    university_id: Optional[str] = None
    department: Optional[str] = None
    role: Optional[UserRole] = UserRole.STUDENT

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    learning_style: Optional[LearningStyle] = None
    department: Optional[str] = None

class UserOut(UserBase):
    id: int
    role: UserRole
    is_active: bool
    is_verified: bool
    university_id: Optional[str] = None
    department: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user_role: UserRole
    user_id: int

class TokenData(BaseModel):
    sub: Optional[int] = None