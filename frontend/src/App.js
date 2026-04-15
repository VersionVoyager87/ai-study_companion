import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StudyProvider } from './context/StudyContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Homepage from './components/Homepage';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import ScheduleView from './components/ScheduleView';
import DocumentUpload from './components/DocumentUpload';
import ProductivityReport from './components/ProductivityReport';
import Recommendations from './components/Recommendations';
import CourseForm from './components/CourseForm';
import CalendarSync from './components/CalendarSync';
import AdminRoute from './components/AdminRoute';
import InstructorRoute from './components/InstructorRoute';
import AdminUsers from './components/AdminUsers';
import AdminStats from './components/AdminStats';
import StudentList from './components/StudentList';
import ClassAnalytics from './components/ClassAnalytics';
import ProfilePage from './components/ProfilePage';
import SettingsPage from './components/SettingsPage';
import { Toaster } from 'react-hot-toast';

// Layout component with sidebar - FIXED FOOTER POSITIONING
const AppLayout = ({ children }) => {
  const location = useLocation();
  const isAuthPage = ['/login', '/register'].includes(location.pathname);
  const isHomepage = location.pathname === '/';

  // Don't show sidebar on homepage, login, or register
  if (isHomepage || isAuthPage) {
    return (
      <div className="min-h-screen flex flex-col">
        <main className="flex-1">
          {children}
        </main>
        <Footer />
      </div>
    );
  }

  // For authenticated pages - sidebar layout with footer at bottom
  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      <div className="flex-1 flex flex-col md:ml-20 lg:ml-72 transition-all duration-300">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StudyProvider>
          <NotificationProvider>
            <Router>
              <AppLayout>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Homepage />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  
                  {/* Student Routes - Protected */}
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/schedule" element={<ScheduleView />} />
                  <Route path="/documents" element={<DocumentUpload />} />
                  <Route path="/productivity" element={<ProductivityReport />} />
                  <Route path="/recommendations" element={<Recommendations />} />
                  <Route path="/courses" element={<CourseForm />} />
                  <Route path="/calendar-sync" element={<CalendarSync />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  
                  {/* Instructor Routes */}
                  <Route path="/students" element={
                    <InstructorRoute>
                      <StudentList />
                    </InstructorRoute>
                  } />
                  <Route path="/class-analytics" element={
                    <InstructorRoute>
                      <ClassAnalytics />
                    </InstructorRoute>
                  } />
                  
                  {/* Admin Routes */}
                  <Route path="/admin/users" element={
                    <AdminRoute>
                      <AdminUsers />
                    </AdminRoute>
                  } />
                  <Route path="/admin/stats" element={
                    <AdminRoute>
                      <AdminStats />
                    </AdminRoute>
                  } />
                  
                  {/* 404 Redirect */}
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </AppLayout>
              <Toaster position="top-right" />
            </Router>
          </NotificationProvider>
        </StudyProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;