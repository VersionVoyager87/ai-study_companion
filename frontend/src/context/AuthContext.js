import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  // Load token and role from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedRole = localStorage.getItem('userRole');
    
    console.log('Stored token on mount:', storedToken ? 'exists' : 'none');
    console.log('Stored role on mount:', storedRole);
    
    if (storedToken) {
      setToken(storedToken);
      if (storedRole) setUserRole(storedRole);
    }
    setLoading(false);
  }, []);

  // Set up axios interceptor for token - runs whenever token changes
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('âœ… Token set in axios headers');
    } else {
      delete api.defaults.headers.common['Authorization'];
      console.log('âŒ Token removed from axios headers');
    }
  }, [token]);

  // Load user when token changes
  useEffect(() => {
    const loadUser = async () => {
      if (token) {
        try {
          console.log('Loading user with token...');
          const response = await api.get('/users/me');
          setUser(response.data);
          setUserRole(response.data.role);
          console.log('âœ… User loaded:', response.data.email, 'Role:', response.data.role);
        } catch (error) {
          console.error('Failed to load user:', error);
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          setToken(null);
          setUserRole(null);
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
    };
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    console.log('Attempting login with:', email);
    
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);
      
      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      console.log('Login response:', response.data);
      
      const { access_token, user_role, user_id } = response.data;
      if (!access_token) {
        throw new Error('No access token received');
      }
      
      console.log('âœ… Login successful, token received');
      console.log('User role:', user_role);
      
      // Store token and user info
      localStorage.setItem('token', access_token);
      localStorage.setItem('userRole', user_role);
      localStorage.setItem('userId', user_id);
      
      setToken(access_token);
      setUserRole(user_role);
      
      // Fetch user data
      const userResponse = await api.get('/users/me');
      setUser(userResponse.data);
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      console.log('Registration successful');
      // Auto login after registration
      await login(userData.email, userData.password);
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = () => {
    console.log('Logging out');
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userId');
    setToken(null);
    setUser(null);
    setUserRole(null);
    delete api.defaults.headers.common['Authorization'];
  };

  // Role-based helper functions
  const hasRole = (roles) => {
    if (!userRole) return false;
    if (Array.isArray(roles)) {
      return roles.includes(userRole);
    }
    return userRole === roles;
  };

  const isAdmin = () => userRole === 'admin';
  const isInstructor = () => userRole === 'instructor';
  const isStudent = () => userRole === 'student';

  const value = {
    user,
    setUser,
    userRole,
    loading,
    login,
    register,
    logout,
    token,
    hasRole,
    isAdmin,
    isInstructor,
    isStudent
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};