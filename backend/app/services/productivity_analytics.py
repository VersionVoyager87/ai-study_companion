from typing import List, Dict, Any
from app.models.study_session import StudySession
from datetime import datetime, timedelta
import math

def compute_productivity_metrics(sessions: List[StudySession]) -> Dict[str, Any]:
    """
    Compute productivity metrics from study sessions
    No mock data - all calculations based on actual session data
    """
    total_sessions = len(sessions)
    completed_sessions = sum(1 for s in sessions if s.completed)
    
    # Calculate completion rate
    completion_rate = completed_sessions / total_sessions if total_sessions > 0 else 0
    
    # Calculate total study hours from completed sessions
    total_study_time = 0.0
    
    for session in sessions:
        if session.completed:
            # If we have actual times, use them
            if session.actual_start and session.actual_end:
                duration = (session.actual_end - session.actual_start).total_seconds() / 3600
                # Only add positive durations (at least 15 minutes)
                if duration >= 0.25:
                    total_study_time += duration
            else:
                # If no actual times, use scheduled duration as estimated study time
                # This is a fallback for sessions marked complete without time tracking
                duration = (session.scheduled_end - session.scheduled_start).total_seconds() / 3600
                if duration >= 0.25:
                    total_study_time += duration
    
    # Round to 1 decimal place
    total_study_time = round(total_study_time, 1)
    
    # Calculate weekly breakdown for chart data
    weekly_data = []
    if sessions:
        # Group by week
        weeks = {}
        for session in sessions:
            # Get week starting Monday
            session_date = session.scheduled_start
            week_start = session_date - timedelta(days=session_date.weekday())
            week_key = week_start.strftime('%Y-%m-%d')
            
            if week_key not in weeks:
                weeks[week_key] = {
                    'week': week_start.strftime('%b %d'),
                    'hours': 0,
                    'completed': 0,
                    'total': 0
                }
            
            # Calculate duration
            if session.completed and session.actual_start and session.actual_end:
                duration = (session.actual_end - session.actual_start).total_seconds() / 3600
                if duration >= 0.25:
                    weeks[week_key]['hours'] += duration
                    weeks[week_key]['completed'] += 1
            elif session.completed:
                # Completed but no actual times - use scheduled
                duration = (session.scheduled_end - session.scheduled_start).total_seconds() / 3600
                if duration >= 0.25:
                    weeks[week_key]['hours'] += duration
                    weeks[week_key]['completed'] += 1
            else:
                # Not completed - still count scheduled hours for planning
                duration = (session.scheduled_end - session.scheduled_start).total_seconds() / 3600
                weeks[week_key]['hours'] += duration
            
            weeks[week_key]['total'] += 1
        
        # Convert to list and sort by week
        weekly_data = sorted(weeks.values(), key=lambda x: datetime.strptime(x['week'], '%b %d'))
        # Keep last 6 weeks
        weekly_data = weekly_data[-6:]
    
    return {
        "total_sessions": total_sessions,
        "completed_sessions": completed_sessions,
        "completion_rate": round(completion_rate, 4),
        "total_study_hours": total_study_time,
        "weekly_data": weekly_data
    }