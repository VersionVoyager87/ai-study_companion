from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum, Boolean, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum

class CourseStatus(str, enum.Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    ARCHIVED = "archived"
    INACTIVE = "inactive"

class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    code = Column(String(20), unique=True, index=True, nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    instructor = Column(String)
    credit_hours = Column(Integer, default=3)
    department = Column(String, nullable=True)
    semester = Column(String, nullable=True)
    color = Column(String, default="#3B82F6")
    status = Column(Enum(CourseStatus), default=CourseStatus.DRAFT)
    is_active = Column(Boolean, default=True)
    max_students = Column(Integer, default=50)
    current_enrollment = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="courses")
    study_sessions = relationship("StudySession", back_populates="course", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="course", cascade="all, delete-orphan")
    enrollments = relationship("Enrollment", back_populates="course", cascade="all, delete-orphan")