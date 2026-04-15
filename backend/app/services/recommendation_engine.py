from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.user import User
from app.models.study_session import StudySession
from app.models.course import Course
from app.models.recommendation import Recommendation
from app.services.ai_service import generate_gemini_response
import logging
import re

logger = logging.getLogger(__name__)

async def generate_recommendations(user_id: int, db: Session):
    """Generate AI-powered recommendations for a user"""
    
    # Get user data
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        logger.warning(f"User {user_id} not found")
        return
    
    # Get user's study sessions
    sessions = db.query(StudySession).filter(
        StudySession.user_id == user_id
    ).order_by(StudySession.scheduled_start.desc()).limit(20).all()
    
    # Get user's courses
    from app.models.enrollment import Enrollment, EnrollmentStatus
    enrolled_courses = db.query(Course).join(Enrollment).filter(
        Enrollment.student_id == user_id,
        Enrollment.status == EnrollmentStatus.ENROLLED
    ).all()
    
    # Get document summary statistics
    from app.models.document import Document
    documents = db.query(Document).filter(Document.user_id == user_id).all()
    processed_docs = len([d for d in documents if d.summary])
    
    # Calculate statistics
    total_sessions = len(sessions)
    completed_sessions = len([s for s in sessions if s.completed])
    completion_rate = (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
    
    # Calculate total study hours
    total_study_hours = 0
    for session in sessions:
        if session.completed and session.actual_start and session.actual_end:
            duration = (session.actual_end - session.actual_start).total_seconds() / 3600
            total_study_hours += duration
    
    # Get recent courses with session data
    course_stats = {}
    for session in sessions[:10]:
        if session.course:
            course_name = session.course.name
            if course_name not in course_stats:
                course_stats[course_name] = {"total": 0, "completed": 0}
            course_stats[course_name]["total"] += 1
            if session.completed:
                course_stats[course_name]["completed"] += 1
    
    # Build comprehensive prompt for AI
    prompt = f"""
You are an expert academic advisor and study coach. Based on the student's data below, generate 3 personalized, actionable study recommendations.

STUDENT PROFILE:
- Learning Style: {user.learning_style.value if user.learning_style else 'reading'}
- Enrolled Courses: {', '.join([c.name for c in enrolled_courses]) if enrolled_courses else 'None'}

STUDY METRICS:
- Total Study Sessions Scheduled: {total_sessions}
- Completed Sessions: {completed_sessions}
- Completion Rate: {completion_rate:.1f}%
- Total Study Hours: {total_study_hours:.1f} hours
- Documents Uploaded: {len(documents)}
- Documents Processed with AI: {processed_docs}

RECENT COURSE PERFORMANCE:
"""
    
    for course, stats in list(course_stats.items())[:5]:
        course_rate = (stats["completed"] / stats["total"] * 100) if stats["total"] > 0 else 0
        prompt += f"- {course}: {stats['completed']}/{stats['total']} sessions completed ({course_rate:.0f}%)\n"
    
    if not course_stats:
        prompt += "- No study sessions completed yet.\n"
    
    prompt += f"""
INSIGHTS:
- Completion Rate Analysis: {"Excellent (above 80%)" if completion_rate >= 80 else "Good (60-80%)" if completion_rate >= 60 else "Needs Improvement (below 60%)" if completion_rate > 0 else "No sessions completed"}
- Document Usage: {"Good use of AI summaries" if processed_docs > 0 else "No documents processed with AI yet"}
- Course Engagement: {len(course_stats)} courses with activity

Based on this data, generate 3 specific, actionable recommendations:

1. **Schedule Optimization** - Focus on improving study consistency and time management
2. **Productivity Enhancement** - Focus on improving completion rates and focus techniques
3. **Content Engagement** - Focus on using AI tools and course materials effectively

For each recommendation:
- Be specific and actionable
- Reference the student's actual data
- Provide concrete steps they can take
- Keep each recommendation to 2-3 sentences
- Make it encouraging and motivating

Format your response exactly as:

SCHEDULE: [recommendation content]
PRODUCTIVITY: [recommendation content]
CONTENT: [recommendation content]
"""
    
    try:
        # Generate AI response
        logger.info(f"Generating AI recommendations for user {user_id}")
        response = await generate_gemini_response(prompt)
        logger.info(f"AI Response received: {response[:300]}...")
        
        # Parse the response
        schedule_match = re.search(r'SCHEDULE:\s*(.*?)(?=PRODUCTIVITY:|$)', response, re.DOTALL)
        productivity_match = re.search(r'PRODUCTIVITY:\s*(.*?)(?=CONTENT:|$)', response, re.DOTALL)
        content_match = re.search(r'CONTENT:\s*(.*?)(?=$)', response, re.DOTALL)
        
        recommendations = []
        
        if schedule_match:
            recommendations.append({
                "type": "schedule",
                "content": schedule_match.group(1).strip()
            })
        else:
            recommendations.append({
                "type": "schedule",
                "content": f"Based on your {completion_rate:.0f}% completion rate, try scheduling shorter study sessions (25-30 minutes) to build consistency. Start with 2 sessions per week and gradually increase."
            })
        
        if productivity_match:
            recommendations.append({
                "type": "productivity",
                "content": productivity_match.group(1).strip()
            })
        else:
            recommendations.append({
                "type": "productivity",
                "content": "Use the Pomodoro Technique: study for 25 minutes, then take a 5-minute break. This helps maintain focus and motivation, especially for longer study sessions."
            })
        
        if content_match:
            recommendations.append({
                "type": "content",
                "content": content_match.group(1).strip()
            })
        else:
            recommendations.append({
                "type": "content",
                "content": f"Upload your course materials for {enrolled_courses[0].name if enrolled_courses else 'your courses'} to get AI summaries and key concepts. This will save you up to 70% on reading time."
            })
        
        # Save recommendations to database
        for rec_data in recommendations[:3]:
            rec = Recommendation(
                user_id=user_id,
                type=rec_data["type"],
                content=rec_data["content"],
                generated_at=func.now(),
                is_read=False
            )
            db.add(rec)
        
        db.commit()
        logger.info(f"Successfully generated and saved {len(recommendations)} recommendations for user {user_id}")
        
    except Exception as e:
        logger.error(f"Error generating AI recommendations: {e}")
        raise Exception(f"AI recommendation generation failed: {str(e)}")