import httpx
from sqlalchemy.orm import Session
from app.models.calendar_token import CalendarToken

def sync_to_google_calendar(user_id: int, db: Session):
    token = db.query(CalendarToken).filter(CalendarToken.user_id == user_id).first()
    if not token:
        # No token, cannot sync
        return False
    # Use token to call Google Calendar API
    # Implementation omitted for brevity
    return True