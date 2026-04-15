import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';
import api from '../services/api';
import { 
  Settings, 
  Bell, 
  Moon, 
  Sun,
  Save,
  Download,
  Shield,
  BellRing,
  Zap,
  Calendar,
  Award,
  AlertCircle
} from 'lucide-react';

const SettingsPage = () => {
  const { user, userRole, isStudent, isInstructor, isAdmin } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { preferences, updatePreferences, unreadCount, markAllAsRead, loadUnreadCount } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('notifications');
  const [notificationsList, setNotificationsList] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [localPrefs, setLocalPrefs] = useState({
    study_reminders: true,
    ai_recommendations: true,
    schedule_updates: true,
    achievements: true
  });
  
  // Stats - Only for students (their own stats)
  const [userStats, setUserStats] = useState({
    total_study_hours: 0,
    completed_sessions: 0,
    total_sessions: 0,
    completion_rate: 0
  });

  // Load user stats from backend - ONLY for students
  useEffect(() => {
    const fetchUserStats = async () => {
      if (!isStudent()) return;
      try {
        const response = await api.get('/productivity/metrics');
        if (response.data) {
          setUserStats({
            total_study_hours: response.data.total_study_hours || 0,
            completed_sessions: response.data.completed_sessions || 0,
            total_sessions: response.data.total_sessions || 0,
            completion_rate: response.data.completion_rate ? (response.data.completion_rate * 100).toFixed(1) : 0
          });
        }
      } catch (error) {
        console.error('Error fetching user stats:', error);
      }
    };
    fetchUserStats();
  }, [isStudent]);

  // Load notifications from backend
  useEffect(() => {
    const fetchNotifications = async () => {
      setNotificationsLoading(true);
      try {
        const response = await api.get('/notifications/list?limit=20');
        setNotificationsList(response.data || []);
      } catch (error) {
        console.error('Error fetching notifications:', error);
        setNotificationsList([]);
      } finally {
        setNotificationsLoading(false);
      }
    };
    fetchNotifications();
  }, [unreadCount]);

  useEffect(() => {
    if (preferences) {
      setLocalPrefs({
        study_reminders: preferences.study_reminders ?? true,
        ai_recommendations: preferences.ai_recommendations ?? true,
        schedule_updates: preferences.schedule_updates ?? true,
        achievements: preferences.achievements ?? true
      });
    }
  }, [preferences]);

  const saveSettings = async () => {
    setLoading(true);
    try {
      await updatePreferences(localPrefs);
      toast.success('Notification settings saved successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      await loadUnreadCount();
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error('Failed to mark notifications as read');
    }
  };

  const handleMarkSingleRead = async (notificationId) => {
    try {
      await api.post(`/notifications/${notificationId}/read`);
      setNotificationsList(prev => prev.map(n => 
        n.id === notificationId ? { ...n, is_read: true } : n
      ));
      await loadUnreadCount();
      toast.success('Notification marked as read');
    } catch (error) {
      toast.error('Failed to mark notification as read');
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await api.delete(`/notifications/${notificationId}`);
      setNotificationsList(prev => prev.filter(n => n.id !== notificationId));
      await loadUnreadCount();
      toast.success('Notification deleted');
    } catch (error) {
      toast.error('Failed to delete notification');
    }
  };

  const exportData = async () => {
    setExportLoading(true);
    try {
      const [userData, notificationsData] = await Promise.all([
        api.get('/users/me'),
        api.get('/notifications?limit=100')
      ]);
      
      let productivityData = null;
      if (isStudent()) {
        productivityData = await api.get('/productivity/metrics');
      }
      
      const exportDataObj = {
        user: {
          email: userData.data.email,
          full_name: userData.data.full_name,
          role: userRole,
          learning_style: userData.data.learning_style,
          department: userData.data.department,
          member_since: userData.data.created_at
        },
        statistics: isStudent() && productivityData ? {
          total_study_hours: productivityData.data.total_study_hours || 0,
          completed_sessions: productivityData.data.completed_sessions || 0,
          total_sessions: productivityData.data.total_sessions || 0,
          completion_rate: productivityData.data.completion_rate ? (productivityData.data.completion_rate * 100).toFixed(1) : 0
        } : { message: "Statistics not available" },
        notifications: {
          total: notificationsData.data?.length || 0,
          unread: notificationsData.data?.filter(n => !n.is_read).length || 0,
          list: notificationsData.data?.slice(0, 20).map(n => ({
            title: n.title,
            message: n.message,
            type: n.type,
            created_at: n.created_at,
            is_read: n.is_read
          })) || []
        },
        preferences: {
          dark_mode: darkMode,
          notifications: localPrefs
        },
        export_date: new Date().toISOString()
      };
      
      const flattenObject = (obj, prefix = '') => {
        let result = [];
        for (const [key, value] of Object.entries(obj)) {
          const newKey = prefix ? `${prefix}.${key}` : key;
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            result.push(...flattenObject(value, newKey));
          } else if (Array.isArray(value)) {
            result.push([newKey, JSON.stringify(value)]);
          } else {
            result.push([newKey, value]);
          }
        }
        return result;
      };
      
      const flatData = flattenObject(exportDataObj);
      const headers = ['Field', 'Value'];
      const csvRows = [headers, ...flatData];
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `study_companion_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Data exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export data');
    } finally {
      setExportLoading(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch(type) {
      case 'study_reminder': return <Calendar className="w-4 h-4 text-blue-500" />;
      case 'ai_recommendation': return <Zap className="w-4 h-4 text-purple-500" />;
      case 'schedule_generated': return <BellRing className="w-4 h-4 text-green-500" />;
      case 'achievement': return <Award className="w-4 h-4 text-yellow-500" />;
      default: return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  // Only 3 tabs - Notifications, Preferences, Privacy & Data
  const tabs = [
    { id: 'notifications', label: 'Notifications', icon: Bell, description: 'View and manage your notifications', roles: ['student', 'instructor', 'admin'] },
    { id: 'preferences', label: 'Preferences', icon: Settings, description: 'Appearance and notification settings', roles: ['student', 'instructor', 'admin'] },
    { id: 'privacy', label: 'Privacy & Data', icon: Shield, description: 'Manage your data and privacy', roles: ['student', 'instructor', 'admin'] }
  ];

  const visibleTabs = tabs.filter(tab => tab.roles.includes(userRole));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account preferences</p>
      </div>

      {/* Stats Cards - Only for students (their own stats) */}
      {isStudent() && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.total_study_hours}</p>
            <p className="text-xs text-gray-500">Total Study Hours</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.completed_sessions}</p>
            <p className="text-xs text-gray-500">Sessions Completed</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.total_sessions}</p>
            <p className="text-xs text-gray-500">Total Sessions</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{userStats.completion_rate}%</p>
            <p className="text-xs text-gray-500">Completion Rate</p>
          </div>
        </div>
      )}

      {/* No stats shown for instructors/admins */}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Tabs */}
        <div className="lg:w-64 shrink-0">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 transition-all ${
                    isActive 
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-l-4 border-blue-500' 
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <div className="text-left flex-1">
                    <div className="text-sm font-medium">{tab.label}</div>
                    <div className="text-xs text-gray-500">{tab.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings Content */}
        <div className="flex-1">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notifications</h2>
                    <p className="text-sm text-gray-500 mt-1">Your recent notifications from the system</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-sm text-blue-500 hover:text-blue-600"
                    >
                      Mark all as read ({unreadCount})
                    </button>
                  )}
                </div>

                {notificationsLoading ? (
                  <div className="py-8 text-center">
                    <LoadingSpinner message="Loading notifications..." />
                  </div>
                ) : notificationsList.length === 0 ? (
                  <div className="py-12 text-center">
                    <Bell className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500">No notifications yet</p>
                    <p className="text-sm text-gray-400 mt-1">When you receive notifications, they will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {notificationsList.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-4 rounded-lg border transition-all ${
                          notif.is_read 
                            ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700' 
                            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-0.5">
                            {getNotificationIcon(notif.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium text-gray-900 dark:text-white">
                                {notif.title}
                              </p>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {!notif.is_read && (
                                  <button
                                    onClick={() => handleMarkSingleRead(notif.id)}
                                    className="text-xs text-blue-500 hover:text-blue-600"
                                  >
                                    Mark read
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteNotification(notif.id)}
                                  className="text-xs text-red-500 hover:text-red-600"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {notif.message}
                            </p>
                            <p className="text-xs text-gray-400 mt-2">
                              {new Date(notif.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!notif.is_read && (
                            <div className="flex-shrink-0">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Preferences Tab */}
            {activeTab === 'preferences' && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notification Preferences</h2>
                <p className="text-sm text-gray-500 mb-6">Choose what notifications you want to receive</p>
                
                <div className="space-y-4">
                  {/* Study Reminders */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Calendar className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Study Reminders</p>
                        <p className="text-sm text-gray-500">Get reminders for upcoming study sessions</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLocalPrefs({ ...localPrefs, study_reminders: !localPrefs.study_reminders })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localPrefs.study_reminders ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localPrefs.study_reminders ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* AI Recommendations */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                        <Zap className="w-4 h-4 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">AI Recommendations</p>
                        <p className="text-sm text-gray-500">Weekly AI-powered study recommendations</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLocalPrefs({ ...localPrefs, ai_recommendations: !localPrefs.ai_recommendations })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localPrefs.ai_recommendations ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localPrefs.ai_recommendations ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Schedule Updates */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                        <BellRing className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Schedule Updates</p>
                        <p className="text-sm text-gray-500">When study schedules are generated or updated</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLocalPrefs({ ...localPrefs, schedule_updates: !localPrefs.schedule_updates })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localPrefs.schedule_updates ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localPrefs.schedule_updates ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Achievements */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                        <Award className="w-4 h-4 text-yellow-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Achievements & Milestones</p>
                        <p className="text-sm text-gray-500">When you reach study milestones or earn achievements</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLocalPrefs({ ...localPrefs, achievements: !localPrefs.achievements })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localPrefs.achievements ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localPrefs.achievements ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={saveSettings}
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {loading ? <LoadingSpinner message="" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Notification Settings
                  </button>
                </div>
              </div>
            )}

            {/* Privacy & Data Tab */}
            {activeTab === 'privacy' && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Privacy & Data</h2>
                <p className="text-sm text-gray-500 mb-6">Manage your personal data and privacy settings</p>
                
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                      <Shield className="w-5 h-5 text-green-500" />
                      <h3 className="font-medium text-gray-900 dark:text-white">Data Protection</h3>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Your data is securely stored and encrypted. We never share your personal information with third parties.
                    </p>
                  </div>

                  <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                      <Download className="w-5 h-5 text-blue-500" />
                      <h3 className="font-medium text-gray-900 dark:text-white">Export Your Data</h3>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      Download all your data including profile information, study statistics, and notification history.
                    </p>
                    <button
                      onClick={exportData}
                      disabled={exportLoading}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                    >
                      {exportLoading ? <LoadingSpinner message="" /> : <Download className="w-4 h-4 mr-2" />}
                      Export Data (CSV)
                    </button>
                  </div>

                  <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <div className="flex items-center gap-3 mb-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600" />
                      <h3 className="font-medium text-gray-900 dark:text-white">Account Information</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Email:</span>
                        <span className="text-gray-900 dark:text-white">{user?.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Member since:</span>
                        <span className="text-gray-900 dark:text-white">
                          {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Role:</span>
                        <span className="text-gray-900 dark:text-white capitalize">{userRole}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;