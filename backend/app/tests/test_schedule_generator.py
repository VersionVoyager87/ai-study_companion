from app.services.schedule_generator import generate_schedule
from datetime import datetime, timedelta
from unittest.mock import Mock

def test_generate_schedule():
    user = Mock(id=1)
    courses = [Mock(id=1), Mock(id=2)]
    start = datetime(2025, 1, 1)
    end = datetime(2025, 1, 3)
    sessions = generate_schedule(user, courses, start, end, None)
    assert len(sessions) <= (end - start).days * len(courses) * 0.5  # approx