import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Users, BookOpen, Calendar, TrendingUp, Loader2, RefreshCw } from 'lucide-react';

const AdminStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Total Users', value: stats?.total_users || 0, icon: Users, color: 'blue' },
    { title: 'Students', value: stats?.total_students || 0, icon: Users, color: 'green' },
    { title: 'Instructors', value: stats?.total_instructors || 0, icon: Users, color: 'purple' },
    { title: 'Total Courses', value: stats?.total_courses || 0, icon: BookOpen, color: 'orange' },
    { title: 'Study Sessions', value: stats?.total_study_sessions || 0, icon: Calendar, color: 'pink' },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">System Statistics</h1>
        <button
          onClick={fetchStats}
          className="p-2 text-gray-500 hover:text-blue-500 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {statCards.map((stat) => (
          <div key={stat.title} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg bg-${stat.color}-100 dark:bg-${stat.color}-900/20`}>
                <stat.icon className={`w-5 h-5 text-${stat.color}-500`} />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stat.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminStats;