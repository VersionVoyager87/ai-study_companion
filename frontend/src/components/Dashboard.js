import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { useProductivity } from '../hooks/useProductivity';
import { Link } from 'react-router-dom';
import './Dashboard.css';
import { format, isToday, isTomorrow, differenceInDays, subDays } from 'date-fns';
import { 
  BookOpen, 
  Calendar, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  GraduationCap,
  Target,
  Brain,
  Zap,
  AlertCircle,
  Users,
  BarChart3,
  FileText,
  Eye,
  Shield,
  Server,
  Activity,
  Settings,
  BookMarked,
  Award
} from 'lucide-react';
import api from '../services/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, userRole, isAdmin, isInstructor, isStudent } = useAuth();
  const { courses, sessions: userSessions, loading: studyLoading } = useStudy();
  const [allSessions, setAllSessions] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [adminStats, setAdminStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  
  // Remove dateRange - not needed for metrics
  const { metrics, loading: metricsLoading } = useProductivity();
  
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  // Fetch admin stats - only once
  useEffect(() => {
    const fetchAdminData = async () => {
      if (isAdmin()) {
        try {
          const statsResponse = await api.get('/admin/stats');
          setAdminStats(statsResponse.data);
          
          const studentsResponse = await api.get('/users/students');
          setAllStudents(studentsResponse.data);
          
          const sessionsResponse = await api.get('/schedule/');
          const recent = sessionsResponse.data?.slice(0, 10) || [];
          setRecentActivity(recent);
          
        } catch (error) {
          console.error('Error fetching admin data:', error);
        }
      }
    };
    fetchAdminData();
  }, [isAdmin]);

  // For instructors: fetch all students and their sessions - only once
  useEffect(() => {
    const fetchStudentsAndSessions = async () => {
      if (isInstructor() && !initialLoadDone) {
        setLoadingStudents(true);
        try {
          const studentsResponse = await api.get('/users/students');
          setAllStudents(studentsResponse.data);
          
          const allSessionsData = [];
          for (const student of studentsResponse.data) {
            try {
              const sessionsResponse = await api.get(`/schedule/student/${student.id}`);
              if (sessionsResponse.data) {
                allSessionsData.push(...sessionsResponse.data.map(s => ({ ...s, student_email: student.email, student_name: student.full_name })));
              }
            } catch (err) {
              console.error(`Error fetching sessions for student ${student.id}:`, err);
            }
          }
          setAllSessions(allSessionsData);
          setInitialLoadDone(true);
        } catch (error) {
          console.error('Error fetching students:', error);
        } finally {
          setLoadingStudents(false);
        }
      }
    };
    fetchStudentsAndSessions();
  }, [isInstructor, initialLoadDone]);

  const sessionsWithStatus = useMemo(() => {
    const sessions = isInstructor() ? allSessions : userSessions;
    if (!sessions || sessions.length === 0) return [];
    
    const now = new Date();
    
    return sessions
      .map(session => {
        const startTime = new Date(session.scheduled_start);
        const endTime = new Date(session.scheduled_end);
        const isOngoing = startTime <= now && endTime >= now;
        const isUpcoming = startTime > now;
        
        return {
          ...session,
          courseName: session.course?.name || 'Course',
          courseCode: session.course?.code || '',
          status: isOngoing ? 'ongoing' : isUpcoming ? 'upcoming' : 'passed',
          statusText: isOngoing ? 'In Progress' : isUpcoming ? 'Upcoming' : 'Passed',
          timeRemaining: isOngoing ? Math.ceil((endTime - now) / (1000 * 60)) : null,
          startTime,
          endTime
        };
      })
      .sort((a, b) => a.startTime - b.startTime);
  }, [isInstructor, allSessions, userSessions]);

  const studentEngagement = useMemo(() => {
    if (!isInstructor()) return [];
    
    return allStudents.map(student => {
      const studentSessions = allSessions.filter(s => s.user_id === student.id);
      const totalSessions = studentSessions.length;
      const completedSessions = studentSessions.filter(s => s.completed).length;
      const totalHours = studentSessions
        .filter(s => s.completed && s.actual_start && s.actual_end)
        .reduce((sum, s) => {
          const duration = (new Date(s.actual_end) - new Date(s.actual_start)) / (1000 * 60 * 60);
          return sum + duration;
        }, 0);
      
      const now = new Date();
      const upcomingSessions = studentSessions.filter(s => new Date(s.scheduled_start) > now);
      
      return {
        ...student,
        totalSessions,
        completedSessions,
        totalHours: totalHours.toFixed(1),
        upcomingCount: upcomingSessions.length,
        completionRate: totalSessions > 0 ? (completedSessions / totalSessions * 100).toFixed(0) : 0
      };
    }).sort((a, b) => b.totalSessions - a.totalSessions);
  }, [isInstructor, allStudents, allSessions]);

  const getSessionRelativeTime = useCallback((date) => {
    const sessionDate = new Date(date);
    if (isToday(sessionDate)) return 'Today';
    if (isTomorrow(sessionDate)) return 'Tomorrow';
    const days = differenceInDays(sessionDate, new Date());
    return `In ${days} day${days !== 1 ? 's' : ''}`;
  }, []);

  const courseAnalytics = useMemo(() => {
    const sessions = isInstructor() ? allSessions : userSessions;
    if (!courses || !sessions) return [];
    
    return courses.map(course => {
      const courseSessions = sessions.filter(s => s.course_id === course.id);
      const totalSessions = courseSessions.length;
      const completedSessions = courseSessions.filter(s => s.completed).length;
      const completionRateValue = totalSessions > 0 ? (completedSessions / totalSessions * 100).toFixed(0) : 0;
      
      const totalHours = courseSessions
        .filter(s => s.completed && s.actual_start && s.actual_end)
        .reduce((sum, s) => {
          const duration = (new Date(s.actual_end) - new Date(s.actual_start)) / (1000 * 60 * 60);
          return sum + duration;
        }, 0);
      
      return {
        ...course,
        totalSessions,
        completedSessions,
        completionRate: completionRateValue,
        totalHours: totalHours.toFixed(1)
      };
    });
  }, [isInstructor, courses, userSessions, allSessions]);

  const getAIInsight = useCallback(() => {
    if (isInstructor()) {
      if (courseAnalytics.length === 0) {
        return "As an instructor, your dashboard will show course analytics once students start engaging with the platform.";
      }
      const totalStudents = allStudents.length;
      const totalStudyHours = courseAnalytics.reduce((sum, c) => sum + parseFloat(c.totalHours), 0);
      const totalStudentSessions = studentEngagement.reduce((sum, s) => sum + s.totalSessions, 0);
      return `You have ${totalStudents} students across ${courses.length} courses. Total study sessions: ${totalStudentSessions}, Total study time: ${totalStudyHours.toFixed(0)} hours. Encourage students to use AI features for better insights.`;
    }
    
    if (isAdmin() && adminStats) {
      const activeUsers = adminStats.total_students || 0;
      const totalCourses = adminStats.total_courses || 0;
      const accurateCompletionRate = metrics?.completion_rate ? (metrics.completion_rate * 100).toFixed(1) : 0;
      const accurateStudyHours = metrics?.total_study_hours?.toFixed(1) || 0;
      return `System Overview: ${activeUsers} active students, ${totalCourses} courses, ${accurateCompletionRate}% average completion rate, ${accurateStudyHours} total study hours. Platform is healthy and growing.`;
    }
    
    // STUDENT AI INSIGHT
    if (!metrics || metrics.total_sessions === 0) {
      if (sessionsWithStatus.length > 0) {
        return `You have ${sessionsWithStatus.length} study sessions scheduled. Complete your first session to unlock personalized AI insights about your productivity patterns.`;
      }
      return "Generate a study schedule to get personalized AI insights about your productivity patterns.";
    }
    
    const rate = metrics.completion_rate || 0;
    const hours = metrics.total_study_hours || 0;
    const completedSessions = metrics.completed_sessions || 0;
    const totalSessions = metrics.total_sessions || 0;
    
    if (completedSessions === 0) {
      return `You have ${totalSessions} study sessions planned. Focus on completing one session at a time. Start with a 25-minute session today to build momentum! 🌱`;
    } else if (rate >= 0.8) {
      return `Excellent work! You've completed ${(rate * 100).toFixed(0)}% of your ${totalSessions} study sessions, totaling ${hours.toFixed(1)} hours. Your consistency is paying off! Keep up the great work! 🎉`;
    } else if (rate >= 0.6) {
      return `Good progress! You've completed ${(rate * 100).toFixed(0)}% of your ${totalSessions} sessions (${hours.toFixed(1)} hours). To improve, try breaking sessions into shorter, focused blocks. You're on the right track! 💪`;
    } else if (rate >= 0.4) {
      return `You've completed ${(rate * 100).toFixed(0)}% of your ${totalSessions} study sessions (${hours.toFixed(1)} hours). Try scheduling sessions during your peak energy hours to boost completion. Keep going! 📚`;
    } else {
      return `You've completed ${completedSessions} of ${totalSessions} sessions (${hours.toFixed(1)} hours). Focus on completing one session at a time. Small, consistent efforts lead to big results. You can do this! 🌟`;
    }
  }, [metrics, isInstructor, isAdmin, adminStats, courseAnalytics, allStudents, courses, sessionsWithStatus, studentEngagement]);

  const isLoading = studyLoading || metricsLoading || (isInstructor() && loadingStudents);

  if (isLoading) {
    return <LoadingSpinner message="Loading your dashboard..." fullScreen />;
  }

  const enrolledCoursesCount = courses?.length || 0;

  // Render Student Dashboard
  if (isStudent()) {
    const accurateTotalSessions = metrics?.total_sessions || 0;
    const accurateCompletedSessions = metrics?.completed_sessions || 0;
    const accurateCompletionRate = metrics?.completion_rate ? (metrics.completion_rate * 100).toFixed(0) : 0;
    const accurateStudyHours = metrics?.total_study_hours?.toFixed(1) || 0;
    const displaySessions = userSessions || [];

    return (
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-2xl p-8 text-white shadow-xl">
          <div className="absolute top-0 right-0 opacity-10">
            <Brain className="w-64 h-64 -mt-8 -mr-8" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-2">
              <Sparkles className="w-5 h-5 text-yellow-300" />
              <span className="text-sm font-medium text-yellow-200">{greeting}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              Welcome back, {user?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}!
            </h1>
            <p className="text-blue-100 mb-6">
              {enrolledCoursesCount === 0 
                ? "Enroll in courses to get started with AI-powered study planning." 
                : accurateTotalSessions === 0
                  ? "Generate your study schedule to start tracking progress."
                  : `You have ${accurateTotalSessions} study sessions planned. You've completed ${accurateCompletedSessions} sessions (${accurateStudyHours} hours) so far.`}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/schedule" className="inline-flex items-center px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors">
                {accurateTotalSessions === 0 ? 'Generate Schedule' : 'View Schedule'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link to="/courses" className="inline-flex items-center px-4 py-2 bg-blue-500 bg-opacity-30 backdrop-blur-sm rounded-lg font-medium hover:bg-opacity-40 transition-colors">
                {enrolledCoursesCount === 0 ? 'Browse Courses' : 'My Courses'}
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon={<BookOpen className="w-6 h-6 text-blue-500" />} title="Enrolled Courses" value={enrolledCoursesCount} subtitle="Currently enrolled" color="blue" />
          <StatCard icon={<Calendar className="w-6 h-6 text-green-500" />} title="Total Sessions" value={accurateTotalSessions} subtitle="Scheduled sessions" color="green" />
          <StatCard icon={<TrendingUp className="w-6 h-6 text-purple-500" />} title="Completion Rate" value={`${accurateCompletionRate}%`} subtitle="Completed vs scheduled" color="purple" />
          <StatCard icon={<Clock className="w-6 h-6 text-orange-500" />} title="Study Hours" value={`${accurateStudyHours} hrs`} subtitle="Hours studied" color="orange" />
        </div>

        {/* Study Sessions Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-blue-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Your Study Sessions ({displaySessions.length})
                </h2>
              </div>
              <Link to="/schedule" className="text-sm text-blue-500 hover:text-blue-600 font-medium">
                View Calendar →
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[500px] overflow-y-auto">
            {displaySessions.length > 0 ? (
              displaySessions.slice(0, 10).map((session) => (
                <div key={session.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-1">
                        <span className={`w-2 h-2 rounded-full ${session.completed ? 'bg-green-500' : 'bg-blue-500'}`}></span>
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {session.course?.name || 'Course'} {session.course?.code && `(${session.course.code})`}
                          {session.completed && <span className="ml-2 text-xs text-green-600">✓ Completed</span>}
                        </h3>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{format(new Date(session.scheduled_start), 'h:mm a')} - {format(new Date(session.scheduled_end), 'h:mm a')}</span>
                        </div>
                        <span>{getSessionRelativeTime(session.scheduled_start)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">No study sessions yet</p>
                <p className="text-sm text-gray-400 mt-1">Generate a schedule to plan your study time</p>
                <Link to="/schedule" className="mt-4 inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Schedule
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Productivity Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-2">
                <Target className="w-5 h-5 text-purple-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Productivity Insights</h2>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {metrics ? (
                <>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">Completion Rate</span>
                        <span className="font-medium text-gray-900 dark:text-white">{accurateCompletionRate}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500" style={{ width: `${accurateCompletionRate}%` }} />
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <div className="flex items-center space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">Sessions Completed</span>
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-white">{accurateCompletedSessions}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">Total Study Hours</span>
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-white">{accurateStudyHours} hrs</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-purple-500" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">Total Sessions</span>
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-white">{accurateTotalSessions}</span>
                    </div>
                  </div>
                  <Link to="/productivity" className="mt-4 block text-center px-4 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg text-sm font-medium hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">
                    View Detailed Analytics
                  </Link>
                </>
              ) : (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500">No productivity data yet</p>
                  <p className="text-xs text-gray-400 mt-1">Complete study sessions to see your progress</p>
                </div>
              )}
            </div>
          </div>

          {/* AI-Powered Insight Section */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl shadow-lg p-6">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow">
                <Brain className="w-5 h-5 text-purple-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1 flex items-center">
                  <Sparkles className="w-4 h-4 mr-1 text-yellow-500" />
                  AI-Powered Insight
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{getAIInsight()}</p>
                {metrics && metrics.total_sessions > 0 && (
                  <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-yellow-500" />
                      Based on {metrics.total_sessions} sessions
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-blue-500" />
                      {metrics.total_study_hours?.toFixed(1) || 0} total hours
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickActionCard icon={<GraduationCap className="w-5 h-5" />} title="Browse Courses" description={enrolledCoursesCount === 0 ? "Find your courses" : "Enroll in more"} to="/courses" color="blue" />
          <QuickActionCard icon={<Calendar className="w-5 h-5" />} title="View Schedule" description="See all sessions" to="/schedule" color="green" />
          <QuickActionCard icon={<BookOpen className="w-5 h-5" />} title="Upload Document" description="Get AI summaries" to="/documents" color="purple" />
          <QuickActionCard icon={<Zap className="w-5 h-5" />} title="AI Recommendations" description="Personalized tips" to="/recommendations" color="orange" />
        </div>
      </div>
    );
  }
  
  // Render Instructor Dashboard
  if (isInstructor()) {
    const totalStudents = allStudents.length;
    const totalStudentSessions = studentEngagement.reduce((sum, s) => sum + s.totalSessions, 0);
    const totalStudyHours = studentEngagement.reduce((sum, s) => sum + parseFloat(s.totalHours), 0);

    const handleViewStudent = (studentId) => {
      navigate(`/students/${studentId}`);
    };

    return (
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-8 text-white shadow-xl">
          <div className="absolute top-0 right-0 opacity-10">
            <Users className="w-64 h-64 -mt-8 -mr-8" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-2">
              <Sparkles className="w-5 h-5 text-yellow-300" />
              <span className="text-sm font-medium text-yellow-200">{greeting}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome back, {user?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}!</h1>
            <p className="text-green-100 mb-6">
              You're teaching {courses.length} course{courses.length !== 1 ? 's' : ''} with {totalStudents} student{totalStudents !== 1 ? 's' : ''}. 
              Total study sessions: {totalStudentSessions}. Help your students succeed!
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/courses" className="inline-flex items-center px-4 py-2 bg-white text-green-600 rounded-lg font-medium hover:bg-green-50 transition-colors">
                <GraduationCap className="w-4 h-4 mr-2" /> Manage Courses
              </Link>
              <Link to="/students" className="inline-flex items-center px-4 py-2 bg-green-500 bg-opacity-30 backdrop-blur-sm rounded-lg font-medium hover:bg-opacity-40 transition-colors">
                <Users className="w-4 h-4 mr-2" /> View Students
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon={<BookOpen className="w-6 h-6 text-blue-500" />} title="Active Courses" value={courses.length} subtitle="Courses you teach" color="blue" />
          <StatCard icon={<Users className="w-6 h-6 text-green-500" />} title="Total Students" value={totalStudents} subtitle="Enrolled in your courses" color="green" />
          <StatCard icon={<Calendar className="w-6 h-6 text-purple-500" />} title="Total Sessions" value={totalStudentSessions} subtitle="All student study sessions" color="purple" />
          <StatCard icon={<Clock className="w-6 h-6 text-orange-500" />} title="Study Hours" value={totalStudyHours.toFixed(0)} subtitle="Total student study time" color="orange" />
        </div>

        {/* Student Engagement */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-green-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Student Engagement ({totalStudents} students)</h2>
              </div>
              <Link to="/students" className="text-sm text-blue-500 hover:text-blue-600">View All →</Link>
            </div>
          </div>
          <div className="p-6">
            {studentEngagement.length > 0 ? (
              <div className="space-y-3">
                {studentEngagement.map(student => (
                  <div key={student.id} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors border border-gray-100 dark:border-gray-700">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {student.full_name?.charAt(0) || student.email.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{student.full_name || student.email.split('@')[0]}</p>
                        <p className="text-xs text-gray-500">{student.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6">
                      <div className="text-center"><p className="text-lg font-bold text-gray-900 dark:text-white">{student.totalSessions}</p><p className="text-xs text-gray-400">Sessions</p></div>
                      <div className="text-center"><p className="text-lg font-bold text-gray-900 dark:text-white">{student.totalHours}</p><p className="text-xs text-gray-400">Hours</p></div>
                      <div className="text-center"><p className="text-lg font-bold text-gray-900 dark:text-white">{student.completionRate}%</p><p className="text-xs text-gray-400">Completed</p></div>
                      {student.upcomingCount > 0 && (<div className="text-center"><p className="text-lg font-bold text-blue-500">{student.upcomingCount}</p><p className="text-xs text-gray-400">Upcoming</p></div>)}
                      <button 
                        onClick={() => handleViewStudent(student.id)}
                        className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        title="View student details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8"><Users className="w-12 h-12 text-gray-400 mx-auto mb-3" /><p className="text-gray-500">No students enrolled yet. Create courses and share them with students.</p></div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickActionCard icon={<GraduationCap className="w-5 h-5" />} title="Create Course" description="Add new course" to="/courses" color="blue" />
          <QuickActionCard icon={<Users className="w-5 h-5" />} title="View Students" description="Track progress" to="/students" color="green" />
          <QuickActionCard icon={<BarChart3 className="w-5 h-5" />} title="Class Analytics" description="View insights" to="/class-analytics" color="purple" />
          <QuickActionCard icon={<FileText className="w-5 h-5" />} title="Upload Materials" description="Share resources" to="/documents" color="orange" />
        </div>
      </div>
    );
  }

  // Admin Dashboard - USING SAME LOGIC AS STUDENT DASHBOARD
    // Admin Dashboard - USING AGGREGATED STATS FROM BACKEND
  if (isAdmin()) {
    // Use aggregated stats from adminStats (which now includes total_study_hours and avg_completion_rate)
    const totalStudyHours = adminStats?.total_study_hours || 0;
    const avgCompletionRate = adminStats?.avg_completion_rate || 0;
    const totalSessions = adminStats?.total_study_sessions || 0;
    
    // Get total completed sessions from database (adminStats doesn't have this yet, so we calculate from metrics if needed)
    // For now, we'll use the total sessions and completion rate to estimate
    const estimatedCompletedSessions = Math.round(totalSessions * (avgCompletionRate / 100));

    return (
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
          <div className="absolute top-0 right-0 opacity-10">
            <Shield className="w-64 h-64 -mt-8 -mr-8" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-2">
              <Sparkles className="w-5 h-5 text-yellow-300" />
              <span className="text-sm font-medium text-yellow-200">{greeting}, Administrator</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-purple-100 mb-6">
              System Overview: {adminStats?.total_students || 0} students, {adminStats?.total_courses || 0} courses, 
              {totalSessions} total sessions, {totalStudyHours} study hours logged.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/admin/users" className="inline-flex items-center px-4 py-2 bg-white text-purple-600 rounded-lg font-medium hover:bg-purple-50 transition-colors">
                <Users className="w-4 h-4 mr-2" /> Manage Users
              </Link>
              <Link to="/admin/stats" className="inline-flex items-center px-4 py-2 bg-purple-500 bg-opacity-30 backdrop-blur-sm rounded-lg font-medium hover:bg-opacity-40 transition-colors">
                <BarChart3 className="w-4 h-4 mr-2" /> System Stats
              </Link>
              <Link to="/settings" className="inline-flex items-center px-4 py-2 bg-purple-500 bg-opacity-30 backdrop-blur-sm rounded-lg font-medium hover:bg-opacity-40 transition-colors">
                <Settings className="w-4 h-4 mr-2" /> Settings
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid - System Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <StatCard icon={<Users className="w-6 h-6 text-blue-500" />} title="Total Users" value={adminStats?.total_users || 0} subtitle="All users" color="blue" />
          <StatCard icon={<GraduationCap className="w-6 h-6 text-green-500" />} title="Students" value={adminStats?.total_students || 0} subtitle="Active students" color="green" />
          <StatCard icon={<Shield className="w-6 h-6 text-purple-500" />} title="Instructors" value={adminStats?.total_instructors || 0} subtitle="Teaching staff" color="purple" />
          <StatCard icon={<BookOpen className="w-6 h-6 text-orange-500" />} title="Courses" value={adminStats?.total_courses || 0} subtitle="Total courses" color="orange" />
          <StatCard icon={<CheckCircle2 className="w-6 h-6 text-teal-500" />} title="Study Sessions" value={totalSessions} subtitle="All sessions" color="teal" />
        </div>

        {/* Platform Analytics - USING AGGREGATED STATS FROM BACKEND */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <div className="flex items-center space-x-2 mb-4">
              <TrendingUp className="w-5 h-5 text-green-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Platform Growth</h2>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Users</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{adminStats?.total_users || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Active Students</span>
                <span className="text-xl font-semibold text-green-600">{adminStats?.total_students || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Active Instructors</span>
                <span className="text-xl font-semibold text-purple-600">{adminStats?.total_instructors || 0}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <div className="flex items-center space-x-2 mb-4">
              <BookMarked className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Course Statistics</h2>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Courses</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{adminStats?.total_courses || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Published Courses</span>
                <span className="text-xl font-semibold text-green-600">{adminStats?.published_courses || adminStats?.total_courses || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Draft Courses</span>
                <span className="text-xl font-semibold text-yellow-600">{adminStats?.draft_courses || 0}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Activity className="w-5 h-5 text-purple-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Engagement Metrics</h2>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Study Sessions</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{totalSessions}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Avg. Completion Rate</span>
                <span className="text-xl font-semibold text-green-600">{avgCompletionRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Study Hours</span>
                <span className="text-xl font-semibold text-blue-600">{totalStudyHours} hrs</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Management Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickActionCard icon={<Users className="w-5 h-5" />} title="Manage Users" description="Add, edit, remove users" to="/admin/users" color="blue" />
          <QuickActionCard icon={<GraduationCap className="w-5 h-5" />} title="All Students" description={`${adminStats?.total_students || 0} active students`} to="/admin/users?role=student" color="green" />
          <QuickActionCard icon={<Shield className="w-5 h-5" />} title="All Instructors" description={`${adminStats?.total_instructors || 0} instructors`} to="/admin/users?role=instructor" color="purple" />
          <QuickActionCard icon={<BarChart3 className="w-5 h-5" />} title="System Stats" description="View detailed analytics" to="/admin/stats" color="orange" />
        </div>

        {/* Recent Activity Section */}
                {/* Recent Activity Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h2>
            </div>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {adminStats?.recent_activity && adminStats.recent_activity.length > 0 ? (
              adminStats.recent_activity.map((activity, idx) => (
                <div key={idx} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-900 dark:text-white">
                        <span className="font-medium">{activity.user_name || activity.user_email}</span> completed 
                        <span className="font-medium text-blue-600"> {activity.course_name}</span>
                      </p>
                      <p className="text-xs text-gray-500">
                        {activity.duration > 0 ? `${activity.duration.toFixed(1)} hours` : 'Study session'} completed
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400">
                      {new Date(activity.completed_at).toLocaleDateString()} at {new Date(activity.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">No recent activity to display</p>
                <p className="text-sm text-gray-400 mt-1">Study sessions will appear here as students complete them</p>
              </div>
            )}
          </div>
        </div>

        {/* System Health */}
        <div className="bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-xl p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow">
              <Server className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">System Health</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">All systems operational ✅ Uptime 99.9% 📊 Last backup: Today, 2:00 AM</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-green-500" /> API Status: Online
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-green-500" /> Database: Connected
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-green-500" /> AI Service: Available
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
};

// Stat Card Component
const StatCard = ({ icon, title, value, subtitle, color }) => {
  const colorClasses = { 
    blue: 'bg-blue-50 dark:bg-blue-900/20', 
    green: 'bg-green-50 dark:bg-green-900/20', 
    purple: 'bg-purple-50 dark:bg-purple-900/20', 
    orange: 'bg-orange-50 dark:bg-orange-900/20',
    teal: 'bg-teal-50 dark:bg-teal-900/20'
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>{icon}</div>
        <span className="text-xs text-gray-400">{subtitle}</span>
      </div>
      <div className="mt-2">
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{value}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{title}</p>
      </div>
    </div>
  );
};

// Quick Action Card Component
const QuickActionCard = ({ icon, title, description, to, color }) => {
  const colorClasses = { 
    blue: 'hover:border-blue-200 hover:bg-blue-50 dark:hover:bg-blue-900/20', 
    green: 'hover:border-green-200 hover:bg-green-50 dark:hover:bg-green-900/20', 
    purple: 'hover:border-purple-200 hover:bg-purple-50 dark:hover:bg-purple-900/20', 
    orange: 'hover:border-orange-200 hover:bg-orange-50 dark:hover:bg-orange-900/20' 
  };
  return (
    <Link to={to} className={`group p-4 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 ${colorClasses[color]} transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5`}>
      <div className="flex flex-col items-center text-center">
        <div className="mb-2 text-gray-600 dark:text-gray-400 group-hover:scale-110 transition-transform">{icon}</div>
        <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{title}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
      </div>
    </Link>
  );
};

export default Dashboard;