import { useStudy } from '../context/StudyContext';
import api from '../services/api';

export const useSchedule = () => {
  const { sessions, fetchSessions } = useStudy();

  const createSession = async (sessionData) => {
    try {
      const response = await api.post('/schedule', sessionData);
      await fetchSessions();
      return response.data;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  };

  const updateSession = async (id, data) => {
    try {
      console.log(`Updating session ${id} with data:`, data);
      const response = await api.put(`/schedule/${id}`, data);
      await fetchSessions();
      return response.data;
    } catch (error) {
      console.error('Error updating session:', error);
      throw error;
    }
  };

  const deleteSession = async (id) => {
    try {
      await api.delete(`/schedule/${id}`);
      await fetchSessions();
    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  };

  const generateSchedule = async (startDate, endDate) => {
    try {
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

  return {
    sessions,
    createSession,
    updateSession,
    deleteSession,
    generateSchedule,
    refreshSessions: fetchSessions
  };
};