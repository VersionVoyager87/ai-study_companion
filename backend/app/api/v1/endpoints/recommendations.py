from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import logging

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.recommendation import Recommendation
from app.schemas.recommendation import RecommendationOut
from app.services.recommendation_engine import generate_recommendations
from app.services.notification_service import NotificationService

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/", response_model=list[RecommendationOut])
def get_recommendations(
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    """Get all recommendations for the current user"""
    recs = db.query(Recommendation).filter(
        Recommendation.user_id == current_user.id
    ).order_by(Recommendation.generated_at.desc()).all()
    return recs

@router.post("/generate")
async def trigger_recommendations(
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    """Generate AI-powered recommendations based on user's study patterns"""
    try:
        logger.info(f"Generating recommendations for user {current_user.id}")
        
        # Generate recommendations using AI
        await generate_recommendations(current_user.id, db)
        
        # Create notification for user after recommendations are generated
        NotificationService.create_notification(
            db, 
            current_user.id,
            "ai_recommendation",
            "New AI Recommendations",
            "New personalized study recommendations are available. Check them out!",
            "low"
        )
        
        logger.info(f"Successfully generated recommendations for user {current_user.id}")
        return {"message": "Recommendations generated successfully"}
    except Exception as e:
        logger.error(f"Failed to generate recommendations: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate recommendations: {str(e)}")

@router.post("/{rec_id}/feedback")
def submit_feedback(
    rec_id: int,
    feedback: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit feedback for a recommendation (useful/not_useful)"""
    rec = db.query(Recommendation).filter(
        Recommendation.id == rec_id,
        Recommendation.user_id == current_user.id
    ).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    
    rec.feedback = feedback.get("feedback")
    db.commit()
    return {"message": "Feedback submitted"}