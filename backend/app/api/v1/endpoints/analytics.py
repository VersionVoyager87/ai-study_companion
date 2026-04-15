from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.dependencies import get_current_user, require_instructor_or_admin
from app.models.user import User, UserRole
from app.models.course import Course
from app.models.study_session import StudySession
from app.models.enrollment import Enrollment, EnrollmentStatus

# Remove the prefix - it will be added in the main router
router = APIRouter()

@router.get("/class")
def get_class_analytics(
    range: str = Query("week", regex="^(week|month|semester)$"),
    course_id: Optional[int] = None,
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """
    Get class analytics for instructors and admins
    """
    
    # Determine date range
    end_date = datetime.now()
    if range == "week":
        start_date = end_date - timedelta(days=7)
    elif range == "month":
        start_date = end_date - timedelta(days=30)
    else:  # semester (approx 4 months)
        start_date = end_date - timedelta(days=120)
    
    # Get courses based on user role and filters
    if current_user.role == UserRole.ADMIN:
        if course_id:
            courses = db.query(Course).filter(Course.id == course_id).all()
        else:
            courses = db.query(Course).all()
    else:  # INSTRUCTOR
        if course_id:
            courses = db.query(Course).filter(
                Course.id == course_id,
                Course.user_id == current_user.id
            ).all()
        else:
            courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    
    if not courses:
        return {
            "active_students": 0,
            "total_students": 0,
            "avg_completion_rate": 0,
            "total_study_hours": 0,
            "engagement": {"labels": [], "sessions": [], "students": []},
            "courses": []
        }
    
    course_ids = [c.id for c in courses]
    
    # Get enrolled students
    enrollments = db.query(Enrollment).filter(
        Enrollment.course_id.in_(course_ids),
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).all()
    
    student_ids = list(set([e.student_id for e in enrollments]))
    total_students = len(student_ids)
    
    # Get active students (those with study sessions in date range)
    active_sessions = db.query(StudySession).filter(
        StudySession.course_id.in_(course_ids),
        StudySession.user_id.in_(student_ids),
        StudySession.scheduled_start >= start_date,
        StudySession.scheduled_start <= end_date,
        StudySession.completed == True
    ).all()
    
    active_student_ids = list(set([s.user_id for s in active_sessions]))
    active_students = len(active_student_ids)
    
    # Calculate completion rate
    total_sessions = db.query(StudySession).filter(
        StudySession.course_id.in_(course_ids),
        StudySession.user_id.in_(student_ids)
    ).count()
    
    completed_sessions = db.query(StudySession).filter(
        StudySession.course_id.in_(course_ids),
        StudySession.user_id.in_(student_ids),
        StudySession.completed == True
    ).count()
    
    avg_completion_rate = (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
    
    # Calculate total study hours
    total_study_hours = db.query(func.sum(
        func.extract('epoch', StudySession.actual_end - StudySession.actual_start) / 3600
    )).filter(
        StudySession.course_id.in_(course_ids),
        StudySession.user_id.in_(student_ids),
        StudySession.completed == True,
        StudySession.actual_start.isnot(None),
        StudySession.actual_end.isnot(None)
    ).scalar() or 0
    
    # Get daily engagement data for chart
    engagement_labels = []
    engagement_sessions = []
    engagement_students = []
    
    current_date = start_date
    while current_date <= end_date:
        day_sessions = db.query(StudySession).filter(
            StudySession.course_id.in_(course_ids),
            StudySession.user_id.in_(student_ids),
            StudySession.completed == True,
            func.date(StudySession.scheduled_start) == current_date.date()
        ).count()
        
        day_students = len(set([s.user_id for s in db.query(StudySession).filter(
            StudySession.course_id.in_(course_ids),
            StudySession.user_id.in_(student_ids),
            StudySession.completed == True,
            func.date(StudySession.scheduled_start) == current_date.date()
        ).all()]))
        
        engagement_labels.append(current_date.strftime("%Y-%m-%d"))
        engagement_sessions.append(day_sessions)
        engagement_students.append(day_students)
        
        current_date += timedelta(days=1)
    
    return {
        "active_students": active_students,
        "total_students": total_students,
        "avg_completion_rate": round(avg_completion_rate, 1),
        "total_study_hours": round(total_study_hours, 1),
        "engagement": {
            "labels": engagement_labels,
            "sessions": engagement_sessions,
            "students": engagement_students
        },
        "courses": [
            {
                "id": c.id,
                "name": c.name,
                "code": c.code,
                "enrolled": db.query(Enrollment).filter(
                    Enrollment.course_id == c.id,
                    Enrollment.status == EnrollmentStatus.ENROLLED
                ).count(),
                "completion_rate": round(
                    db.query(StudySession).filter(
                        StudySession.course_id == c.id,
                        StudySession.completed == True
                    ).count() / max(
                        db.query(StudySession).filter(StudySession.course_id == c.id).count(), 1
                    ) * 100, 1
                )
            }
            for c in courses
        ]
    }

@router.get("/student/{student_id}")
def get_student_analytics(
    student_id: int,
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """
    Get analytics for a specific student (instructor only)
    """
    # Check if student exists
    student = db.query(User).filter(User.id == student_id, User.role == UserRole.STUDENT).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get student's study sessions
    sessions = db.query(StudySession).filter(StudySession.user_id == student_id).all()
    
    completed = len([s for s in sessions if s.completed])
    total_study_hours = sum([
        (s.actual_end - s.actual_start).total_seconds() / 3600 
        for s in sessions if s.completed and s.actual_start and s.actual_end
    ])
    
    # Get enrolled courses
    enrollments = db.query(Enrollment).filter(
        Enrollment.student_id == student_id,
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).all()
    
    courses = []
    for e in enrollments:
        course = db.query(Course).filter(Course.id == e.course_id).first()
        if course:
            course_sessions = [s for s in sessions if s.course_id == course.id]
            course_completed = len([s for s in course_sessions if s.completed])
            courses.append({
                "id": course.id,
                "name": course.name,
                "code": course.code,
                "instructor": course.instructor,
                "sessions": len(course_sessions),
                "completed": course_completed,
                "completion_rate": round(course_completed / max(len(course_sessions), 1) * 100, 1)
            })
    
    return {
        "student": {
            "id": student.id,
            "email": student.email,
            "full_name": student.full_name,
            "department": student.department
        },
        "statistics": {
            "total_sessions": len(sessions),
            "completed_sessions": completed,
            "completion_rate": round(completed / max(len(sessions), 1) * 100, 1),
            "total_study_hours": round(total_study_hours, 1),
            "courses_enrolled": len(courses)
        },
        "courses": courses
    }