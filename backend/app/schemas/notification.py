from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

class NotificationBase(BaseModel):
    type: str
    title: str
    message: str
    priority: str = "medium"

class NotificationCreate(NotificationBase):
    user_id: Optional[int] = None

class NotificationOut(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    data: Optional[str] = None
    created_at: datetime
    read_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None

class NotificationCount(BaseModel):
    count: int

class NotificationPreferences(BaseModel):
    study_reminders: bool = True
    ai_recommendations: bool = True
    schedule_updates: bool = True
    achievements: bool = True
    email_notifications: bool = False