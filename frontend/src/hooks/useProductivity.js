import { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const useProductivity = (startDate, endDate) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuth();
  const abortControllerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!user || !token) {
        setLoading(false);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setLoading(true);
      
      try {
        let url = '/productivity/metrics';
        if (startDate && endDate) {
          const startParam = startDate.toISOString();
          const endParam = endDate.toISOString();
          url = url + '?start_date=' + startParam + '&end_date=' + endParam;
        }
        
        const response = await api.get(url, {
          signal: abortController.signal
        });
        
        if (isMountedRef.current) {
          setMetrics(response.data);
          setLoading(false);
        }
      } catch (error) {
        if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
          return;
        }
        
        console.error('Error fetching productivity metrics:', error);
        if (isMountedRef.current) {
          setMetrics(null);
          setLoading(false);
        }
      }
    };

    fetchMetrics();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [startDate, endDate, user, token]);

  return { metrics, loading };
};

