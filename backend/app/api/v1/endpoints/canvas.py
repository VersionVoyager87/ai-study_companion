from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter()

@router.get("/sync")
def sync_canvas(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Placeholder: implement Canvas API integration
    return {"message": "Canvas sync not implemented yet"}