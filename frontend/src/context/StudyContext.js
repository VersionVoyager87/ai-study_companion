import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const StudyContext = createContext();

export const useStudy = () => useContext(StudyContext);

export const StudyProvider = ({ children }) => {
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuth();

  const fetchCourses = useCallback(async () => {
    if (!user || !token) return;
    try {
      const res = await api.get('/courses/');
      setCourses(res.data);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  }, [user, token]);

  const fetchSessions = useCallback(async (start, end) => {
    if (!user || !token) return;
    try {
      let url = '/schedule/';
      if (start && end) {
        const startParam = start.toISOString();
        const endParam = end.toISOString();
        url = url + '?start_date=' + startParam + '&end_date=' + endParam;
      }
      const res = await api.get(url);
      setSessions(res.data);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  }, [user, token]);

  const fetchDocuments = useCallback(async () => {
    if (!user || !token) return;
    try {
      const res = await api.get('/documents/');
      setDocuments(res.data);
    } catch (error) {
      console.error('Error fetching documents:', error);
    }
  }, [user, token]);

  const fetchRecommendations = useCallback(async () => {
    if (!user || !token) return;
    try {
      const res = await api.get('/recommendations/');
      setRecommendations(res.data);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  }, [user, token]);

  useEffect(() => {
    const loadData = async () => {
      if (user && token) {
        setLoading(true);
        await Promise.all([
          fetchCourses(),
          fetchSessions(),
          fetchDocuments(),
          fetchRecommendations()
        ]);
        setLoading(false);
      } else {
        setLoading(false);
      }
    };
    loadData();
  }, [user, token, fetchCourses, fetchSessions, fetchDocuments, fetchRecommendations]);

  const value = {
    courses,
    sessions,
    documents,
    recommendations,
    loading,
    fetchCourses,
    fetchSessions,
    fetchDocuments,
    fetchRecommendations
  };

  return (
    <StudyContext.Provider value={value}>
      {children}
    </StudyContext.Provider>
  );
};

