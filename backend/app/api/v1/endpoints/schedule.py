from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List
from datetime import datetime

from app.core.database import get_db
from app.dependencies import get_current_user, require_instructor_or_admin
from app.models.user import User, UserRole
from app.models.course import Course
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.study_session import StudySession
from app.schemas.study_session import StudySessionOut, StudySessionUpdate
from app.services.schedule_generator import generate_schedule
from app.services.notification_service import NotificationService

router = APIRouter()

# Add a test endpoint to verify the router is working
@router.get("/test")
def test_route():
    return {"message": "Schedule router is working"}

@router.post("/generate", response_model=List[StudySessionOut])
def generate_study_schedule(
    start_date: datetime,
    end_date: datetime,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate AI-powered study schedule based on user's courses"""
    
    # Get courses based on user role
    if current_user.role == UserRole.STUDENT:
        courses = db.query(Course).join(Enrollment).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.status == EnrollmentStatus.ENROLLED,
            Course.status == "PUBLISHED",
            Course.is_active == True
        ).all()
    elif current_user.role == UserRole.INSTRUCTOR:
        courses = db.query(Course).filter(
            Course.user_id == current_user.id,
            Course.is_active == True
        ).all()
    else:
        courses = db.query(Course).filter(Course.is_active == True).all()
    
    if not courses:
        raise HTTPException(
            status_code=400, 
            detail="No courses found. Please enroll in courses first."
        )
    
    sessions = generate_schedule(current_user, courses, start_date, end_date, db)
    
    for session in sessions:
        db.add(session)
    db.commit()
    
    for session in sessions:
        db.refresh(session)
    
    # Create notification for user
    NotificationService.create_notification(
        db, current_user.id,
        "schedule_generated",
        "Study Schedule Generated",
        f"Your AI-powered study schedule has been created with {len(sessions)} sessions for the next 7 days.",
        "high"
    )
    
    return sessions

@router.get("/", response_model=List[StudySessionOut])
def get_schedule(
    start_date: datetime = None,
    end_date: datetime = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's study schedule with course details"""
    query = db.query(StudySession).options(
        joinedload(StudySession.course)
    ).filter(StudySession.user_id == current_user.id)
    
    if start_date:
        query = query.filter(StudySession.scheduled_start >= start_date)
    if end_date:
        query = query.filter(StudySession.scheduled_end <= end_date)
    
    sessions = query.order_by(StudySession.scheduled_start).all()
    
    # Manually ensure course data is loaded
    for session in sessions:
        if session.course_id and not session.course:
            session.course = db.query(Course).filter(Course.id == session.course_id).first()
    
    return sessions

@router.put("/{session_id}", response_model=StudySessionOut)
def update_session(
    session_id: int,
    session_data: StudySessionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a study session"""
    session = db.query(StudySession).filter(
        StudySession.id == session_id,
        StudySession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Update only provided fields
    update_data = session_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(session, key, value)
    
    db.commit()
    db.refresh(session)
    
    # Load course data
    if session.course_id:
        session.course = db.query(Course).filter(Course.id == session.course_id).first()
    
    return session

@router.delete("/{session_id}", status_code=204)
def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a study session"""
    session = db.query(StudySession).filter(
        StudySession.id == session_id,
        StudySession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    db.delete(session)
    db.commit()
    
@router.get("/student/{student_id}", response_model=List[StudySessionOut])
def get_student_sessions(
    student_id: int,
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """Get all study sessions for a specific student (instructor only)"""
    # Verify student exists
    student = db.query(User).filter(User.id == student_id, User.role == UserRole.STUDENT).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    sessions = db.query(StudySession).filter(StudySession.user_id == student_id).all()
    
    # Load course data for each session
    for session in sessions:
        if session.course_id:
            session.course = db.query(Course).filter(Course.id == session.course_id).first()
    
    return sessions