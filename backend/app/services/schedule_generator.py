from datetime import datetime, timedelta
from typing import List, Dict, Tuple
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.course import Course
from app.models.study_session import StudySession
from app.services.ai_service import generate_gemini_response
import json
import logging
import asyncio

logger = logging.getLogger(__name__)

class ScheduleGenerator:
    """AI-Powered Study Schedule Generator"""
    
    def __init__(self, user: User, courses: List[Course], start_date: datetime, end_date: datetime):
        self.user = user
        self.courses = courses
        self.start_date = start_date
        self.end_date = end_date
        self.days = (end_date - start_date).days + 1
        
    async def generate(self) -> List[StudySession]:
        """Generate optimized study schedule using AI"""
        sessions = []
        
        # Calculate course priorities based on credit hours
        course_priorities = self._calculate_priorities()
        
        # Get optimal study times based on user's learning style
        optimal_times = await self._get_optimal_study_times()
        
        # Generate sessions for each day
        for day in range(self.days):
            current_date = self.start_date + timedelta(days=day)
            daily_sessions = await self._generate_daily_schedule(
                current_date, 
                course_priorities, 
                optimal_times
            )
            sessions.extend(daily_sessions)
        
        return sessions
    
    def _calculate_priorities(self) -> Dict[int, float]:
        """Calculate priority for each course based on credit hours"""
        priorities = {}
        total_credits = sum(c.credit_hours or 3 for c in self.courses)
        
        for course in self.courses:
            # Base priority from credit hours
            credit_weight = (course.credit_hours or 3) / total_credits
            priorities[course.id] = credit_weight
            
        return priorities
    
    async def _get_optimal_study_times(self) -> List[Tuple[int, int]]:
        """Get optimal study time slots based on learning style"""
        learning_style = self.user.learning_style or "reading"
        
        prompt = f"""
        Based on the learning style '{learning_style}', suggest 3 optimal 2-hour study time slots during the day.
        Return as JSON array of [start_hour, end_hour] where hours are 0-23.
        Example: [[9, 11], [14, 16], [19, 21]]
        """
        
        try:
            response = await generate_gemini_response(prompt)
            # Parse AI response
            import re
            numbers = re.findall(r'\d+', response)
            if len(numbers) >= 6:
                slots = []
                for i in range(0, len(numbers), 2):
                    if i+1 < len(numbers):
                        start = int(numbers[i])
                        end = int(numbers[i+1])
                        if 8 <= start <= 21 and start < end:
                            slots.append((start, end))
                if slots:
                    return slots[:3]
        except Exception as e:
            logger.error(f"Error getting optimal times: {e}")
        
        # Default based on learning style if AI fails
        if learning_style == "morning":
            return [(8, 10), (10, 12), (14, 16)]
        elif learning_style == "evening":
            return [(16, 18), (19, 21), (21, 23)]
        else:
            return [(9, 11), (14, 16), (19, 21)]
    
    async def _generate_daily_schedule(
        self, 
        date: datetime, 
        priorities: Dict[int, float],
        optimal_times: List[Tuple[int, int]]
    ) -> List[StudySession]:
        """Generate schedule for a single day"""
        sessions = []
        
        # Determine if it's a weekend
        is_weekend = date.weekday() >= 5
        
        # Study hours based on day type
        study_hours_per_day = 4 if is_weekend else 6
        
        # Distribute study hours across optimal times
        remaining_hours = study_hours_per_day
        session_duration = 2
        
        for start_hour, end_hour in optimal_times:
            if remaining_hours <= 0:
                break
                
            slot_duration = end_hour - start_hour
            if slot_duration >= session_duration:
                # Select course not scheduled today
                scheduled_courses = [s.course_id for s in sessions]
                available_courses = [
                    c for c in self.courses 
                    if c.id not in scheduled_courses
                ]
                
                if available_courses:
                    selected_course = max(
                        available_courses, 
                        key=lambda c: priorities.get(c.id, 0)
                    )
                    
                    session_start = datetime(
                        date.year, date.month, date.day, start_hour, 0
                    )
                    session_end = session_start + timedelta(hours=session_duration)
                    
                    notes = await self._generate_session_notes(selected_course)
                    
                    session = StudySession(
                        user_id=self.user.id,
                        course_id=selected_course.id,
                        scheduled_start=session_start,
                        scheduled_end=session_end,
                        completed=False,
                        notes=notes
                    )
                    sessions.append(session)
                    remaining_hours -= session_duration
        
        return sessions
    
    async def _generate_session_notes(self, course: Course) -> str:
        """Generate AI-powered study notes for the session"""
        prompt = f"""
        Create a brief, actionable study tip for the course "{course.name}".
        Keep it under 80 characters. Be specific and encouraging.
        Return only the tip, no quotes or explanations.
        """
        
        try:
            response = await generate_gemini_response(prompt)
            return response.strip()[:100]
        except Exception as e:
            logger.error(f"Error generating notes: {e}")
            return f"Review key concepts from {course.name}"


def generate_schedule(
    user: User, 
    courses: List[Course], 
    start_date: datetime, 
    end_date: datetime, 
    db: Session
) -> List[StudySession]:
    """Main entry point for schedule generation"""
    generator = ScheduleGenerator(user, courses, start_date, end_date)
    
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        sessions = loop.run_until_complete(generator.generate())
        loop.close()
        return sessions
    except Exception as e:
        logger.error(f"Error generating schedule: {e}")
        raise