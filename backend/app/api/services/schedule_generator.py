from datetime import datetime, timedelta
from typing import List
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.course import Course
from app.models.study_session import StudySession
import random

def generate_schedule(user: User, courses: List[Course], start_date: datetime, end_date: datetime, db: Session) -> List[StudySession]:
    # Simple rule-based schedule generation for now. In a real implementation, ML would be used.
    sessions = []
    days = (end_date - start_date).days + 1
    for day in range(days):
        current_date = start_date + timedelta(days=day)
        # Skip weekends? maybe not
        for course in courses:
            # Randomly assign study sessions, but in reality, should prioritize deadlines
            if random.random() < 0.3:  # 30% chance to have a session for this course today
                start_hour = 9 + random.randint(0, 8)
                duration = random.choice([1, 2])
                scheduled_start = datetime(current_date.year, current_date.month, current_date.day, start_hour, 0)
                scheduled_end = scheduled_start + timedelta(hours=duration)
                session = StudySession(
                    user_id=user.id,
                    course_id=course.id,
                    scheduled_start=scheduled_start,
                    scheduled_end=scheduled_end,
                    completed=False
                )
                sessions.append(session)
    return sessions