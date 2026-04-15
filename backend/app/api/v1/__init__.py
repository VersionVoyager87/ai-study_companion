from fastapi import APIRouter
from .endpoints import auth, users, courses, documents, schedule, productivity, recommendations, calendar
from .endpoints import admin, analytics, notifications  # Add notifications here

api_router = APIRouter()

# Auth endpoints
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])

# User endpoints
api_router.include_router(users.router, prefix="/users", tags=["users"])

# Course endpoints
api_router.include_router(courses.router, prefix="/courses", tags=["courses"])

# Document endpoints
api_router.include_router(documents.router, prefix="/documents", tags=["documents"])

# Schedule endpoints
api_router.include_router(schedule.router, prefix="/schedule", tags=["schedule"])

# Productivity endpoints
api_router.include_router(productivity.router, prefix="/productivity", tags=["productivity"])

# Recommendations endpoints
api_router.include_router(recommendations.router, prefix="/recommendations", tags=["recommendations"])

# Calendar endpoints
api_router.include_router(calendar.router, prefix="/calendar", tags=["calendar"])

# Admin endpoints
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])

# Analytics endpoints
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])

# Notifications endpoints - Add this
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])