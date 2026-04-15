from sqlalchemy.orm import Session
from app.models.user import User
from app.models.study_session import StudySession
from app.models.recommendation import Recommendation
from app.services.ai_service import generate_gemini_response

async def generate_recommendations(user_id: int, db: Session):
    # Fetch user data
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return
    # Fetch recent sessions (last 7 days)
    sessions = db.query(StudySession).filter(StudySession.user_id == user_id).order_by(StudySession.scheduled_start.desc()).limit(10).all()
    # Simple prompt for AI
    prompt = f"User's learning style: {user.learning_style.value}. Recent study sessions: "
    for s in sessions:
        prompt += f"Course {s.course.name} scheduled {s.scheduled_start} completed={s.completed}. "
    prompt += "Provide 3 actionable study improvement suggestions."
    response = await generate_gemini_response(prompt)
    # Store recommendations
    rec = Recommendation(
        user_id=user_id,
        type="productivity",
        content=response
    )
    db.add(rec)
    db.commit()