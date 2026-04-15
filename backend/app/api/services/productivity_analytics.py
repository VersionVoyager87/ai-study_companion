from typing import List, Dict, Any
from app.models.study_session import StudySession
from datetime import datetime, timedelta

def compute_productivity_metrics(sessions: List[StudySession]) -> Dict[str, Any]:
    total_sessions = len(sessions)
    completed_sessions = sum(1 for s in sessions if s.completed)
    completion_rate = completed_sessions / total_sessions if total_sessions > 0 else 0
    # total study time (actual)
    total_study_time = 0
    for s in sessions:
        if s.actual_start and s.actual_end:
            total_study_time += (s.actual_end - s.actual_start).total_seconds() / 3600
    return {
        "total_sessions": total_sessions,
        "completed_sessions": completed_sessions,
        "completion_rate": completion_rate,
        "total_study_hours": total_study_time
    }