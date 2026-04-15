import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';
import { 
  User, 
  Mail, 
  GraduationCap, 
  Calendar, 
  Edit2, 
  Save, 
  X,
  Shield,
  Users,
  BookOpen,
  Clock,
  Award,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  BarChart3
} from 'lucide-react';

const ProfilePage = () => {
  const { user, userRole, isAdmin, isInstructor, isStudent } = useAuth();
  const { darkMode } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    learning_style: 'reading'
  });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        learning_style: user.learning_style || 'reading'
      });
      fetchUserStats();
    }
  }, [user]);

  const fetchUserStats = async () => {
    try {
      // Different endpoint for different roles
      let endpoint = '/users/stats';
      
      // For instructors, get teaching stats
      if (isInstructor()) {
        endpoint = '/users/instructor-stats';
      }
      // For admins, get system stats
      else if (isAdmin()) {
        endpoint = '/admin/stats';
      }
      
      const response = await api.get(endpoint);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set default stats based on role
      if (isInstructor()) {
        setStats({
          total_courses: 0,
          total_students: 0,
          total_study_hours: 0,
          avg_completion_rate: 0
        });
      } else if (isAdmin()) {
        setStats({
          total_users: 0,
          total_students: 0,
          total_instructors: 0,
          total_courses: 0,
          total_study_sessions: 0
        });
      } else {
        setStats({
          total_courses: 0,
          total_study_hours: 0,
          completed_sessions: 0,
          completion_rate: 0
        });
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await api.put('/users/me', formData);
      setFormData(response.data);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Failed to update profile');
      console.error('Update error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      full_name: user?.full_name || '',
      learning_style: user?.learning_style || 'reading'
    });
    setIsEditing(false);
  };

  const getRoleBadge = () => {
    if (isAdmin()) {
      return { icon: Shield, text: 'Administrator', color: 'text-red-500', bg: 'bg-red-100 dark:bg-red-900/30' };
    }
    if (isInstructor()) {
      return { icon: Users, text: 'Instructor', color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' };
    }
    return { icon: GraduationCap, text: 'Student', color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' };
  };

  const roleInfo = getRoleBadge();
  const RoleIcon = roleInfo.icon;

  const learningStyles = [
    { value: 'visual', label: 'Visual Learner', icon: '👁️', description: 'Learn best with images, diagrams, and visual aids' },
    { value: 'auditory', label: 'Auditory Learner', icon: '👂', description: 'Learn best through listening and discussion' },
    { value: 'reading', label: 'Reading/Writing Learner', icon: '📖', description: 'Learn best through reading and writing notes' },
    { value: 'kinesthetic', label: 'Kinesthetic Learner', icon: '🏃', description: 'Learn best through hands-on activities' }
  ];

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!user) {
    return <LoadingSpinner message="Loading profile..." fullScreen />;
  }

  // Render different stats based on role
  const renderStats = () => {
    if (!stats) return null;

    // STUDENT STATS
    if (isStudent()) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<BookOpen className="w-5 h-5" />}
            title="Total Courses"
            value={stats.total_courses || 0}
            color="blue"
          />
          <StatCard
            icon={<Clock className="w-5 h-5" />}
            title="Study Hours"
            value={stats.total_study_hours?.toFixed(1) || '0'}
            unit="hrs"
            color="green"
          />
          <StatCard
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="Completed Sessions"
            value={stats.completed_sessions || 0}
            color="purple"
          />
          <StatCard
            icon={<TrendingUp className="w-5 h-5" />}
            title="Completion Rate"
            value={stats.completion_rate ? `${(stats.completion_rate * 100).toFixed(0)}%` : '0%'}
            color="orange"
          />
        </div>
      );
    }

    // INSTRUCTOR STATS
    if (isInstructor()) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<BookOpen className="w-5 h-5" />}
            title="Courses Teaching"
            value={stats.total_courses || 0}
            color="blue"
          />
          <StatCard
            icon={<Users className="w-5 h-5" />}
            title="Total Students"
            value={stats.total_students || 0}
            color="green"
          />
          <StatCard
            icon={<Clock className="w-5 h-5" />}
            title="Student Study Hours"
            value={stats.total_study_hours?.toFixed(1) || '0'}
            unit="hrs"
            color="purple"
          />
          <StatCard
            icon={<TrendingUp className="w-5 h-5" />}
            title="Avg Completion Rate"
            value={stats.avg_completion_rate ? `${stats.avg_completion_rate.toFixed(0)}%` : '0%'}
            color="orange"
          />
        </div>
      );
    }

    // ADMIN STATS
    if (isAdmin()) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Users className="w-5 h-5" />}
            title="Total Users"
            value={stats.total_users || 0}
            color="blue"
          />
          <StatCard
            icon={<GraduationCap className="w-5 h-5" />}
            title="Students"
            value={stats.total_students || 0}
            color="green"
          />
          <StatCard
            icon={<Shield className="w-5 h-5" />}
            title="Instructors"
            value={stats.total_instructors || 0}
            color="purple"
          />
          <StatCard
            icon={<BookOpen className="w-5 h-5" />}
            title="Courses"
            value={stats.total_courses || 0}
            color="orange"
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Manage your personal information and account settings
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
        {/* Cover Image */}
        <div className="h-32 bg-gradient-to-r from-blue-600 to-purple-600"></div>
        
        {/* Profile Info */}
        <div className="relative px-6 pb-6">
          <div className="flex flex-col md:flex-row items-start md:items-end -mt-12 mb-4">
            <div className="flex items-center space-x-4">
              <div className="w-24 h-24 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center shadow-lg border-4 border-white dark:border-gray-800">
                <span className="text-3xl font-bold text-white">
                  {user?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </span>
              </div>
              <div className="mt-8">
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {user?.full_name || 'User'}
                  </h2>
                  <span className={`px-2 py-1 text-xs rounded-full ${roleInfo.bg} ${roleInfo.color} flex items-center gap-1`}>
                    <RoleIcon className="w-3 h-3" />
                    {roleInfo.text}
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-sm flex items-center gap-1 mt-1">
                  <Mail className="w-3 h-3" />
                  {user?.email}
                </p>
              </div>
            </div>
            <div className="md:ml-auto mt-4 md:mt-0">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Profile
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {loading ? <LoadingSpinner message="" /> : <Save className="w-4 h-4 mr-2" />}
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="inline-flex items-center px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Profile Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <User className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
                  {isEditing ? (
                    <input
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleInputChange}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  ) : (
                    <p className="text-gray-900 dark:text-white">{user?.full_name || 'Not set'}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Member Since</p>
                  <p className="text-gray-900 dark:text-white">{formatDate(user?.created_at)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Learning Style</p>
                  {isEditing ? (
                    <select
                      name="learning_style"
                      value={formData.learning_style}
                      onChange={handleInputChange}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      {learningStyles.map(style => (
                        <option key={style.value} value={style.value}>
                          {style.icon} {style.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-gray-900 dark:text-white">
                      {learningStyles.find(s => s.value === user?.learning_style)?.label || 'Reading/Writing Learner'}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {learningStyles.find(s => s.value === user?.learning_style)?.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Role-Specific Stats Cards */}
      {renderStats()}
    </div>
  );
};

const StatCard = ({ icon, title, value, unit, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600',
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4 hover:shadow-xl transition-shadow">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <span className="text-xs text-gray-500">{title}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">
        {value}{unit && <span className="text-sm ml-1 font-normal text-gray-500">{unit}</span>}
      </p>
    </div>
  );
};

export default ProfilePage;