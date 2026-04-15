from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.course import Course
from app.models.study_session import StudySession
from app.models.user import User, UserRole

from app.core.database import get_db
from app.dependencies import get_current_active_user, require_instructor_or_admin
from app.schemas.user import UserOut, UserUpdate

router = APIRouter()

@router.get("/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_active_user)):
    return current_user

@router.put("/me", response_model=UserOut)
def update_current_user(
    update: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    if update.full_name is not None:
        current_user.full_name = update.full_name
    if update.learning_style is not None:
        current_user.learning_style = update.learning_style
    if update.department is not None:
        current_user.department = update.department
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/students", response_model=list[UserOut])
def get_all_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_instructor_or_admin)
):
    students = db.query(User).filter(User.role == UserRole.STUDENT).all()
    return students

@router.get("/stats")
def get_user_stats(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get statistics for the current user based on their role"""
    
    # For STUDENTS: show personal study stats
    if current_user.role == UserRole.STUDENT:
        # Get enrolled courses count
        total_courses = db.query(Enrollment).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).count()
        
        # Get study sessions stats
        sessions = db.query(StudySession).filter(
            StudySession.user_id == current_user.id
        ).all()
        
        total_sessions = len(sessions)
        completed_sessions = len([s for s in sessions if s.completed])
        completion_rate = completed_sessions / total_sessions if total_sessions > 0 else 0
        
        # Get total study hours
        total_study_hours = sum([
            (s.actual_end - s.actual_start).total_seconds() / 3600 
            for s in sessions if s.completed and s.actual_start and s.actual_end
        ])
        
        return {
            "total_courses": total_courses,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "completion_rate": round(completion_rate, 4),
            "total_study_hours": round(total_study_hours, 1)
        }
    
    # For INSTRUCTORS: show teaching stats
    elif current_user.role == UserRole.INSTRUCTOR:
        # Get courses taught
        courses = db.query(Course).filter(Course.user_id == current_user.id).all()
        course_ids = [c.id for c in courses]
        total_courses = len(courses)
        
        # Get enrolled students across all courses
        enrollments = db.query(Enrollment).filter(
            Enrollment.course_id.in_(course_ids),
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).all()
        student_ids = list(set([e.student_id for e in enrollments]))
        total_students = len(student_ids)
        
        # Get study sessions from students
        sessions = db.query(StudySession).filter(
            StudySession.course_id.in_(course_ids),
            StudySession.user_id.in_(student_ids)
        ).all()
        
        total_sessions = len(sessions)
        completed_sessions = len([s for s in sessions if s.completed])
        avg_completion_rate = (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
        
        # Get total study hours
        total_study_hours = sum([
            (s.actual_end - s.actual_start).total_seconds() / 3600 
            for s in sessions if s.completed and s.actual_start and s.actual_end
        ])
        
        return {
            "total_courses": total_courses,
            "total_students": total_students,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "avg_completion_rate": round(avg_completion_rate, 1),
            "total_study_hours": round(total_study_hours, 1)
        }
    
    # For ADMINS: show system stats
    else:
        total_users = db.query(User).count()
        total_students = db.query(User).filter(User.role == UserRole.STUDENT).count()
        total_instructors = db.query(User).filter(User.role == UserRole.INSTRUCTOR).count()
        total_admins = db.query(User).filter(User.role == UserRole.ADMIN).count()
        total_courses = db.query(Course).count()
        total_study_sessions = db.query(StudySession).count()
        
        return {
            "total_users": total_users,
            "total_students": total_students,
            "total_instructors": total_instructors,
            "total_admins": total_admins,
            "total_courses": total_courses,
            "total_study_sessions": total_study_sessions
        }

@router.get("/instructor-stats")
def get_instructor_stats(
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """Get teaching statistics for instructors (admin can also view)"""
    
    # If admin is viewing, they can specify an instructor_id? For now, show own stats
    if current_user.role == UserRole.ADMIN:
        # For admin, show all instructors summary
        instructors = db.query(User).filter(User.role == UserRole.INSTRUCTOR).all()
        total_instructors = len(instructors)
        total_courses = db.query(Course).count()
        total_students = db.query(User).filter(User.role == UserRole.STUDENT).count()
        
        return {
            "total_instructors": total_instructors,
            "total_courses": total_courses,
            "total_students": total_students
        }
    
    # For instructors, show their own stats
    courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    course_ids = [c.id for c in courses]
    total_courses = len(courses)
    
    enrollments = db.query(Enrollment).filter(
        Enrollment.course_id.in_(course_ids),
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).all()
    student_ids = list(set([e.student_id for e in enrollments]))
    total_students = len(student_ids)
    
    sessions = db.query(StudySession).filter(
        StudySession.course_id.in_(course_ids),
        StudySession.user_id.in_(student_ids)
    ).all()
    
    total_sessions = len(sessions)
    completed_sessions = len([s for s in sessions if s.completed])
    avg_completion_rate = (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
    
    total_study_hours = sum([
        (s.actual_end - s.actual_start).total_seconds() / 3600 
        for s in sessions if s.completed and s.actual_start and s.actual_end
    ])
    
    return {
        "total_courses": total_courses,
        "total_students": total_students,
        "total_sessions": total_sessions,
        "completed_sessions": completed_sessions,
        "avg_completion_rate": round(avg_completion_rate, 1),
        "total_study_hours": round(total_study_hours, 1)
    }