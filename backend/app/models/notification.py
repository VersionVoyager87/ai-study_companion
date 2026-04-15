from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum

class NotificationType(str, enum.Enum):
    STUDY_REMINDER = "study_reminder"
    AI_RECOMMENDATION = "ai_recommendation"
    SCHEDULE_GENERATED = "schedule_generated"
    DOCUMENT_PROCESSED = "document_processed"
    COURSE_ENROLLMENT = "course_enrollment"
    SYSTEM_ALERT = "system_alert"
    ACHIEVEMENT = "achievement"

class NotificationPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String, nullable=False)
    priority = Column(String, default=NotificationPriority.MEDIUM.value)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    data = Column(Text, nullable=True)  # JSON data for additional info
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    read_at = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="notifications")