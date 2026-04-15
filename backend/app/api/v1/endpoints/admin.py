from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.dependencies import require_admin
from app.models.user import User, UserRole
from app.schemas.user import UserOut
from app.models.course import Course
from app.models.study_session import StudySession
from app.models.enrollment import Enrollment, EnrollmentStatus

# Remove the prefix here - it will be added in the main router
router = APIRouter()

@router.get("/stats")
def get_system_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Get system statistics (admin only)"""
    total_users = db.query(User).count()
    total_students = db.query(User).filter(User.role == UserRole.STUDENT).count()
    total_instructors = db.query(User).filter(User.role == UserRole.INSTRUCTOR).count()
    total_admins = db.query(User).filter(User.role == UserRole.ADMIN).count()
    total_courses = db.query(Course).count()
    total_study_sessions = db.query(StudySession).count()
    
    # Calculate total study hours across all students
    total_study_hours = db.query(func.sum(
        func.extract('epoch', StudySession.actual_end - StudySession.actual_start) / 3600
    )).filter(
        StudySession.completed == True,
        StudySession.actual_start.isnot(None),
        StudySession.actual_end.isnot(None)
    ).scalar() or 0
    
    # Calculate average completion rate across all students
    students = db.query(User).filter(User.role == UserRole.STUDENT).all()
    total_student_sessions = 0
    total_completed_sessions = 0
    
    for student in students:
        student_sessions = db.query(StudySession).filter(StudySession.user_id == student.id).count()
        student_completed = db.query(StudySession).filter(
            StudySession.user_id == student.id,
            StudySession.completed == True
        ).count()
        total_student_sessions += student_sessions
        total_completed_sessions += student_completed
    
    avg_completion_rate = (total_completed_sessions / total_student_sessions * 100) if total_student_sessions > 0 else 0
    
    # Get recent activity (last 10 completed study sessions)
    recent_activity = db.query(
        StudySession,
        User.email.label('user_email'),
        User.full_name.label('user_name'),
        Course.name.label('course_name')
    ).join(
        User, StudySession.user_id == User.id
    ).join(
        Course, StudySession.course_id == Course.id
    ).filter(
        StudySession.completed == True
    ).order_by(
        desc(StudySession.actual_end)
    ).limit(10).all()
    
    # Format recent activity for frontend
    formatted_activity = []
    for activity in recent_activity:
        session = activity[0]
        formatted_activity.append({
            "id": session.id,
            "user_email": activity.user_email,
            "user_name": activity.user_name,
            "course_name": activity.course_name,
            "completed_at": session.actual_end.isoformat() if session.actual_end else session.updated_at.isoformat() if session.updated_at else session.created_at.isoformat(),
            "duration": (session.actual_end - session.actual_start).total_seconds() / 3600 if session.actual_end and session.actual_start else 0
        })
    
    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_instructors": total_instructors,
        "total_admins": total_admins,
        "total_courses": total_courses,
        "total_study_sessions": total_study_sessions,
        "total_study_hours": round(total_study_hours, 1),
        "avg_completion_rate": round(avg_completion_rate, 1),
        "recent_activity": formatted_activity
    }

@router.get("/users", response_model=List[UserOut])
def get_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    role: Optional[UserRole] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Get all users (admin only)"""
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    users = query.offset(skip).limit(limit).all()
    return users

@router.get("/users/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Get a specific user by ID (admin only)"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    role: UserRole,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Update a user's role (admin only)"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.role = role
    db.commit()
    return {"message": f"User {user.email} role updated to {role.value}"}

@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Soft delete a user (admin only)"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_active = False
    db.commit()
    return {"message": f"User {user.email} deactivated successfully"}