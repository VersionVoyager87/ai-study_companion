from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.services.calendar_sync import sync_to_google_calendar

router = APIRouter()

@router.post("/sync")
def sync_calendar(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = sync_to_google_calendar(current_user.id, db)
    if result:
        return {"message": "Calendar synced successfully"}
    else:
        raise HTTPException(status_code=400, detail="Failed to sync calendar")