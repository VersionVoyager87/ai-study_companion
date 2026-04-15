from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
import json
import logging

from app.models.notification import Notification, NotificationPriority
from app.models.user import User, UserRole

logger = logging.getLogger(__name__)


class NotificationService:
    
    @staticmethod
    def create_notification(
        db: Session,
        user_id: int,
        notification_type: str,
        title: str,
        message: str,
        priority: str = NotificationPriority.MEDIUM.value,
        data: dict = None
    ) -> Notification:
        """Create a new notification for a user"""
        try:
            notification = Notification(
                user_id=user_id,
                type=notification_type,
                priority=priority,
                title=title,
                message=message,
                data=json.dumps(data) if data else None
            )
            db.add(notification)
            db.commit()
            db.refresh(notification)
            logger.info(f"Created notification for user {user_id}: {title}")
            return notification
        except Exception as e:
            logger.error(f"Failed to create notification: {e}")
            db.rollback()
            raise e
    
    @staticmethod
    def create_notification_for_all_students(
        db: Session,
        notification_type: str,
        title: str,
        message: str,
        priority: str = NotificationPriority.MEDIUM.value
    ) -> List[Notification]:
        """Create notification for all students"""
        students = db.query(User).filter(
            User.role == UserRole.STUDENT, 
            User.is_active == True
        ).all()
        notifications = []
        for student in students:
            notification = NotificationService.create_notification(
                db, student.id, notification_type, title, message, priority
            )
            notifications.append(notification)
        return notifications
    
    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: int,
        limit: int = 20,
        unread_only: bool = False
    ) -> List[Notification]:
        """Get notifications for a user"""
        query = db.query(Notification).filter(Notification.user_id == user_id)
        if unread_only:
            query = query.filter(Notification.is_read == False)
        return query.order_by(Notification.created_at.desc()).limit(limit).all()
    
    @staticmethod
    def mark_as_read(db: Session, notification_id: int, user_id: int) -> bool:
        """Mark a notification as read"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        if notification:
            notification.is_read = True
            notification.read_at = datetime.now()
            db.commit()
            return True
        return False
    
    @staticmethod
    def mark_all_as_read(db: Session, user_id: int) -> int:
        """Mark all notifications as read for a user"""
        result = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).update({"is_read": True, "read_at": datetime.now()})
        db.commit()
        return result
    
    @staticmethod
    def get_unread_count(db: Session, user_id: int) -> int:
        """Get unread notification count for a user"""
        return db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).count()
    
    @staticmethod
    def delete_notification(db: Session, notification_id: int, user_id: int) -> bool:
        """Delete a notification"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        if notification:
            db.delete(notification)
            db.commit()
            return True
        return False
    
    @staticmethod
    def get_notification_preferences(db: Session, user_id: int) -> Dict[str, Any]:
        """Get user's notification preferences"""
        user = db.query(User).filter(User.id == user_id).first()
        if user and hasattr(user, 'notification_prefs') and user.notification_prefs:
            try:
                return json.loads(user.notification_prefs)
            except:
                pass
        return {
            "study_reminders": True,
            "ai_recommendations": True,
            "schedule_updates": True,
            "achievements": True,
            "email_notifications": False
        }
    
    @staticmethod
    def update_notification_preferences(db: Session, user_id: int, preferences: Dict[str, Any]) -> Dict[str, Any]:
        """Update user's notification preferences"""
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            user.notification_prefs = json.dumps(preferences)
            db.commit()
        return preferences