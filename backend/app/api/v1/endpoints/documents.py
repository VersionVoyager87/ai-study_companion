from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from typing import List
import time
import os
import shutil

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserRole
from app.models.course import Course
from app.models.document import Document
from app.schemas.document import DocumentOut
from app.services.document_processing import process_document_with_gemini
from app.services.notification_service import NotificationService
from app.models.enrollment import Enrollment, EnrollmentStatus

router = APIRouter()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Allowed file extensions
ALLOWED_EXTENSIONS = {'.pdf', '.docx', '.txt', '.doc', '.ppt', '.pptx'}

@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    course_id: int = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify course exists
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check file extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Check file size (10MB limit)
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    if file_size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be less than 10MB")
    
    # For students, check if they are enrolled in the course
    if current_user.role == UserRole.STUDENT:
        enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == current_user.id,
            Enrollment.course_id == course_id,
            Enrollment.status == EnrollmentStatus.ENROLLED
        ).first()
        if not enrollment:
            raise HTTPException(status_code=403, detail="You are not enrolled in this course")
    
    # For instructors, check if they own the course
    elif current_user.role == UserRole.INSTRUCTOR:
        if course.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="You do not own this course")
    
    # Create user-specific folder
    user_folder = os.path.join(UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_folder, exist_ok=True)
    
    # Save file with timestamp to avoid duplicates
    timestamp = int(time.time())
    safe_filename = file.filename.replace(" ", "_")
    filename = f"{timestamp}_{safe_filename}"
    file_path = os.path.join(user_folder, filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Store document WITHOUT processing
    doc = Document(
        user_id=current_user.id,
        course_id=course_id,
        filename=file.filename,
        file_path=file_path,
        summary=None,
        keywords=None
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    return doc

@router.post("/{doc_id}/process", response_model=DocumentOut)
async def process_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get document
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if file exists
    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Document file not found")
    
    # Process with Gemini
    try:
        summary, keywords = await process_document_with_gemini(doc.file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI processing failed: {str(e)}")
    
    # Update document
    doc.summary = summary
    doc.keywords = keywords
    db.commit()
    db.refresh(doc)
    
    # Create notification for user
    NotificationService.create_notification(
        db, current_user.id,
        "document_processed",
        "Document Processed",
        f"Your document '{doc.filename}' has been analyzed by AI. Summary and key concepts are ready.",
        "medium"
    )
    
    return doc

@router.get("/", response_model=list[DocumentOut])
def get_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == current_user.id).all()
    return docs

@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(doc_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    db.delete(doc)
    db.commit()