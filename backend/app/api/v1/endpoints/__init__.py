from .auth import router as auth_router
from .users import router as users_router
from .courses import router as courses_router
from .documents import router as documents_router
from .schedule import router as schedule_router
from .productivity import router as productivity_router
from .recommendations import router as recommendations_router
from .calendar import router as calendar_router
from .admin import router as admin_router
from .analytics import router as analytics_router
from .notifications import router as notifications_router  # Add this line

__all__ = [
    "auth_router",
    "users_router", 
    "courses_router",
    "documents_router",
    "schedule_router",
    "productivity_router",
    "recommendations_router",
    "calendar_router",
    "admin_router",
    "analytics_router",
    "notifications_router"  # Add this line
]