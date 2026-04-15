from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import logging
import re

from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserOut, Token
from app.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()

def validate_email_domain(email: str) -> bool:
    """Validate email domain for university registration"""
    allowed_domains = ['edu', 'governors.edu', 'gsu.edu', 'student.edu']
    domain = email.split('@')[-1]
    return any(domain.endswith(allowed) for allowed in allowed_domains)

@router.post("/register", response_model=UserOut)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user exists
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Validate email domain for student registration
    if not validate_email_domain(user_data.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please use a valid university email address"
        )
    
    # Create new user - use role from request, default to STUDENT
    hashed_password = get_password_hash(user_data.password)
    
    # Role assignment logic
    # In production, you might want to restrict who can become admin/instructor
    role = user_data.role if user_data.role else UserRole.STUDENT
    
    # Optional: Restrict admin/instructor creation (for security)
    # Only allow STUDENT role from registration, admin/instructor must be created by existing admin
    # For development, we'll allow all roles
    # role = UserRole.STUDENT  # Uncomment this for production
    
    user = User(
        email=user_data.email,
        hashed_password=hashed_password,
        full_name=user_data.full_name,
        role=role,
        learning_style=user_data.learning_style or "reading",
        university_id=user_data.university_id,
        department=user_data.department
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    logger.info(f"New user registered: {user.email} (role: {user.role})")
    return user

@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == form_data.username, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
    
    if not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
    
    # Create token with role information
    access_token = create_access_token(data={
        "sub": user.id,
        "role": user.role.value
    })
    
    logger.info(f"Login successful: {user.email} (role: {user.role})")
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_role": user.role,
        "user_id": user.id
    }

@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user