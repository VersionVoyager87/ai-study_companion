from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional

from app.core.database import get_db
from app.dependencies import get_current_user, require_admin, require_instructor_or_admin
from app.models.user import User, UserRole
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.schemas.course import CourseCreate, CourseOut, CourseUpdate, CourseWithEnrollment

router = APIRouter()

@router.get("/", response_model=List[CourseOut])
def get_courses(
    current_user: User = Depends(get_current_user),
    status: Optional[CourseStatus] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get courses based on user role"""
    
    query = db.query(Course)
    
    # Filter by status if provided
    if status:
        query = query.filter(Course.status == status)
    if department:
        query = query.filter(Course.department == department)
    if semester:
        query = query.filter(Course.semester == semester)
    
    if current_user.role == UserRole.ADMIN:
        # Admin sees all courses
        courses = query.all()
        
    elif current_user.role == UserRole.INSTRUCTOR:
        # Instructor sees courses they teach
        courses = query.filter(Course.user_id == current_user.id).all()
        
    else:  # STUDENT
        # Student sees enrolled courses
        enrolled_subquery = db.query(Enrollment.course_id).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).subquery()
        courses = query.filter(Course.id.in_(enrolled_subquery)).all()
    
    return courses

@router.get("/available", response_model=List[CourseOut])
def get_available_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get courses available for enrollment (students only)"""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=403, detail="Only students can view available courses")
    
    # Get IDs of courses student is already enrolled in
    enrolled_subquery = db.query(Enrollment.course_id).filter(
        Enrollment.student_id == current_user.id,
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).subquery()
    
    # Get published courses not enrolled in
    courses = db.query(Course).filter(
        Course.status == CourseStatus.PUBLISHED,
        Course.id.not_in(enrolled_subquery),
        Course.is_active == True
    ).all()
    
    return courses

@router.get("/my-courses", response_model=List[CourseOut])
def get_my_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get courses the current user is associated with"""
    if current_user.role == UserRole.INSTRUCTOR:
        courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    elif current_user.role == UserRole.STUDENT:
        enrolled_subquery = db.query(Enrollment.course_id).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).subquery()
        courses = db.query(Course).filter(Course.id.in_(enrolled_subquery)).all()
    else:  # ADMIN
        courses = db.query(Course).all()
    
    return courses

@router.get("/{course_id}", response_model=CourseOut)
def get_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check access permissions
    if current_user.role == UserRole.STUDENT:
        # Check if student is enrolled
        enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.course_id == course_id,
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).first()
        if not enrollment and course.status != CourseStatus.PUBLISHED:
            raise HTTPException(status_code=403, detail="Not enrolled in this course")
    
    return course

@router.post("/", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(
    course_data: CourseCreate,
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """Create a new course (Instructor or Admin only)"""
    # Check if course code already exists
    if course_data.code:
        existing = db.query(Course).filter(Course.code == course_data.code).first()
        if existing:
            raise HTTPException(status_code=400, detail="Course code already exists")
    
    # Create course with status from request (defaults to PUBLISHED if not provided)
    course = Course(
        **course_data.model_dump(),
        user_id=current_user.id
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

@router.put("/{course_id}", response_model=CourseOut)
def update_course(
    course_id: int,
    update: CourseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check permissions
    if current_user.role != UserRole.ADMIN and course.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this course")
    
    for key, value in update.model_dump(exclude_unset=True).items():
        setattr(course, key, value)
    
    db.commit()
    db.refresh(course)
    return course

@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    course_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Delete a course (Admin only)"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Soft delete by setting inactive
    course.is_active = False
    course.status = CourseStatus.ARCHIVED
    db.commit()
    
    return None

@router.post("/{course_id}/enroll")
def enroll_in_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Enroll a student in a course"""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=403, detail="Only students can enroll in courses")
    
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    if course.status != CourseStatus.PUBLISHED:
        raise HTTPException(status_code=400, detail="Course is not available for enrollment")
    
    if course.current_enrollment >= course.max_students:
        raise HTTPException(status_code=400, detail="Course is full")
    
    # Check if already enrolled
    existing = db.query(Enrollment).filter(
        Enrollment.student_id == current_user.id,
        Enrollment.course_id == course_id
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled")
    
    enrollment = Enrollment(
        student_id=current_user.id,
        course_id=course_id
    )
    db.add(enrollment)
    course.current_enrollment += 1
    db.commit()
    
    return {"message": "Successfully enrolled", "course": course.name}

@router.delete("/{course_id}/drop")
def drop_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Drop a course (Student only)"""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=403, detail="Only students can drop courses")
    
    enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == current_user.id,
        Enrollment.course_id == course_id,
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).first()
    
    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled in this course")
    
    enrollment.status = EnrollmentStatus.DROPPED
    course = db.query(Course).filter(Course.id == course_id).first()
    if course:
        course.current_enrollment -= 1
    
    db.commit()
    
    return {"message": "Successfully dropped course"}

@router.get("/{course_id}/students")
def get_course_students(
    course_id: int,
    current_user: User = Depends(require_instructor_or_admin),
    db: Session = Depends(get_db)
):
    """Get all students enrolled in a course (Instructor or Admin only)"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check if instructor owns the course
    if current_user.role != UserRole.ADMIN and course.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view students")
    
    enrollments = db.query(Enrollment).filter(
        Enrollment.course_id == course_id,
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).all()
    
    students = []
    for e in enrollments:
        students.append({
            "id": e.student.id,
            "email": e.student.email,
            "full_name": e.student.full_name,
            "enrolled_at": e.enrolled_at,
            "grade": e.grade
        })
    
    return {"course": course.name, "students": students, "total": len(students)}