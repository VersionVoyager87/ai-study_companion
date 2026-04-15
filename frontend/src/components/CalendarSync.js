import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  RefreshCw,
  Link2,
  Unlink,
  Clock,
  Check,
  X,
  ExternalLink,
  Settings,
  Bell,
  Shield
} from 'lucide-react';

const CalendarSync = () => {
  const [syncing, setSyncing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [showSetup, setShowSetup] = useState(false);
  const [calendarSettings, setCalendarSettings] = useState({
    autoSync: true,
    reminderMinutes: 30,
    calendarName: 'Study Companion'
  });

  // Check connection status on mount
  useEffect(() => {
    checkConnectionStatus();
  }, []);

  const checkConnectionStatus = async () => {
    try {
      const response = await api.get('/calendar/status');
      setIsConnected(response.data.connected);
      if (response.data.lastSync) {
        setLastSync(new Date(response.data.lastSync));
      }
    } catch (err) {
      console.error('Failed to check calendar status:', err);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await api.post('/calendar/sync');
      toast.success('Calendar synced successfully!');
      setLastSync(new Date());
      setIsConnected(true);
    } catch (err) {
      if (err.response?.status === 401) {
        toast.error('Please authorize Google Calendar first');
        setShowSetup(true);
      } else {
        toast.error(err.response?.data?.detail || 'Failed to sync calendar');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleConnect = async () => {
    try {
      // Redirect to Google OAuth
      const response = await api.get('/calendar/auth-url');
      window.location.href = response.data.url;
    } catch (err) {
      toast.error('Failed to connect to Google Calendar');
    }
  };

  const handleDisconnect = async () => {
    if (window.confirm('Disconnect from Google Calendar? Your study schedule will no longer sync.')) {
      try {
        await api.post('/calendar/disconnect');
        setIsConnected(false);
        setLastSync(null);
        toast.success('Disconnected from Google Calendar');
      } catch (err) {
        toast.error('Failed to disconnect');
      }
    }
  };

  const handleAutoSyncToggle = () => {
    setCalendarSettings(prev => ({ ...prev, autoSync: !prev.autoSync }));
    toast.success(`Auto-sync ${!calendarSettings.autoSync ? 'enabled' : 'disabled'}`);
  };

  const formatLastSync = () => {
    if (!lastSync) return 'Never';
    const now = new Date();
    const diffMinutes = Math.floor((now - lastSync) / (1000 * 60));
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    return lastSync.toLocaleDateString();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Calendar Sync</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Connect your Google Calendar to sync study sessions and never miss a study time
        </p>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
        {/* Connection Status Header */}
        <div className={`px-6 py-4 border-b ${isConnected ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${isConnected ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-200 dark:bg-gray-600'}`}>
                {isConnected ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {isConnected ? 'Connected to Google Calendar' : 'Not Connected'}
                </h2>
                {isConnected && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Last sync: {formatLastSync()}
                  </p>
                )}
              </div>
            </div>
            {isConnected && (
              <button
                onClick={handleDisconnect}
                className="text-sm text-red-500 hover:text-red-600 flex items-center space-x-1"
              >
                <Unlink className="w-3 h-3" />
                <span>Disconnect</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Status Message */}
          {!isConnected ? (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
              <div className="flex items-start space-x-3">
                <Bell className="w-5 h-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                    Connect to Google Calendar
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                    Link your Google Calendar to automatically sync your study schedule. Your study sessions will appear in your calendar with reminders.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                <div>
                  <p className="text-sm text-green-700 dark:text-green-300 font-medium">
                    Calendar Connected
                  </p>
                  <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                    Your study schedule is syncing with Google Calendar. Study sessions will appear with reminders.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Sync Button */}
          <div className="flex justify-center">
            <button
              onClick={isConnected ? handleSync : handleConnect}
              disabled={syncing}
              className={`inline-flex items-center px-8 py-3 rounded-xl font-medium transition-all ${
                isConnected
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg hover:-translate-y-0.5'
                  : 'bg-gradient-to-r from-green-600 to-teal-600 text-white hover:shadow-lg hover:-translate-y-0.5'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {syncing ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : isConnected ? (
                <RefreshCw className="w-5 h-5 mr-2" />
              ) : (
                <Link2 className="w-5 h-5 mr-2" />
              )}
              {syncing ? 'Syncing...' : isConnected ? 'Sync Now' : 'Connect Google Calendar'}
            </button>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
              <Clock className="w-5 h-5 text-blue-500 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Automatic Sync</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Study sessions sync automatically when created</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
              <Bell className="w-5 h-5 text-purple-500 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Smart Reminders</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Get notified before your study sessions</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
              <ExternalLink className="w-5 h-5 text-green-500 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">One-Click Access</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Open calendar directly from your schedule</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Section */}
      {isConnected && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Sync Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Auto-sync</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Automatically sync new study sessions</p>
              </div>
              <button
                onClick={handleAutoSyncToggle}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  calendarSettings.autoSync ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    calendarSettings.autoSync ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Reminder Time</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Get notified before study sessions</p>
              </div>
              <select
                value={calendarSettings.reminderMinutes}
                onChange={(e) => setCalendarSettings(prev => ({ ...prev, reminderMinutes: parseInt(e.target.value) }))}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
                <option value={120}>2 hours before</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Calendar Name</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Calendar where sessions will appear</p>
              </div>
              <input
                type="text"
                value={calendarSettings.calendarName}
                onChange={(e) => setCalendarSettings(prev => ({ ...prev, calendarName: e.target.value }))}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-40"
              />
            </div>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-2xl p-6">
        <div className="flex items-start space-x-4">
          <div className="p-2 bg-white dark:bg-gray-800 rounded-xl shadow">
            <Shield className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Secure & Private</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Your calendar data is securely stored and only used to sync your study schedule. We never share your information with third parties.
            </p>
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span className="flex items-center space-x-1">
                <Check className="w-3 h-3 text-green-500" />
                <span>OAuth 2.0 Authentication</span>
              </span>
              <span className="flex items-center space-x-1">
                <Check className="w-3 h-3 text-green-500" />
                <span>Read-only calendar access</span>
              </span>
              <span className="flex items-center space-x-1">
                <Check className="w-3 h-3 text-green-500" />
                <span>Revoke anytime</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarSync;