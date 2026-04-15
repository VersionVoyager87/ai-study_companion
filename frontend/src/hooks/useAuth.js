import { useAuth as useAuthContext } from '../context/AuthContext';

export const useAuth = () => {
  const { 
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
  } = useAuthContext();
  
  return { 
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
};
