import { useStudy } from '../context/StudyContext';
import api from '../services/api';

export const useStudySession = () => {
  const { sessions, fetchSessions } = useStudy();

  const completeSession = async (sessionId, actualStart, actualEnd) => {
    try {
      await api.put(`/schedule/${sessionId}`, {
        actual_start: actualStart,
        actual_end: actualEnd,
        completed: true
      });
      await fetchSessions();
    } catch (error) {
      console.error('Error completing session:', error);
      throw error;
    }
  };

  const generateSchedule = async (startDate, endDate) => {
  try {
    // Fix: Use query params correctly
    const response = await api.post('/schedule/generate', null, {
      params: {
        start_date: startDate,
        end_date: endDate
      }
    });
    await fetchSessions();
    return response.data;
  } catch (error) {
    console.error('Error generating schedule:', error);
    throw error;
  }
};
  return { sessions, completeSession, generateSchedule, refreshSessions: fetchSessions };
};