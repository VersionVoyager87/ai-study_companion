from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from datetime import datetime, timedelta

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.study_session import StudySession
from app.services.productivity_analytics import compute_productivity_metrics

router = APIRouter()

@router.get("/metrics")
def get_productivity_metrics(
    start_date: datetime = None,
    end_date: datetime = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get productivity metrics for the current user
    All metrics are calculated from actual session data
    """
    query = db.query(StudySession).filter(StudySession.user_id == current_user.id)
    
    if start_date:
        query = query.filter(StudySession.scheduled_start >= start_date)
    if end_date:
        query = query.filter(StudySession.scheduled_end <= end_date)
    
    sessions = query.order_by(StudySession.scheduled_start.desc()).all()
    metrics = compute_productivity_metrics(sessions)
    
    return metrics