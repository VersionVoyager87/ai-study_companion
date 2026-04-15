import React, { useState, useMemo, useCallback } from 'react';
import LoadingSpinner from './LoadingSpinner';
import { useProductivity } from '../hooks/useProductivity';
import { useStudy } from '../context/StudyContext';
import { useAuth } from '../hooks/useAuth';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  Calendar,
  Target,
  Award,
  ArrowUp,
  ArrowDown,
  Minus,
  AlertCircle,
  BarChart3,
  PieChart,
  LineChart,
  Brain,
  Sparkles,
  Zap
} from 'lucide-react';
import { format, subDays, eachDayOfInterval, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const ProductivityReport = () => {
  const { metrics, loading: metricsLoading } = useProductivity();
  const { sessions, loading: sessionsLoading } = useStudy();
  const { user } = useAuth();
  const [chartType, setChartType] = useState('line');
  const [dateRange, setDateRange] = useState('7days');

  // Calculate weekly data from actual sessions
  const weeklyData = useMemo(() => {
    if (!sessions || sessions.length === 0) return [];

    const weeks = new Map();
    
    sessions.forEach(session => {
      const sessionDate = new Date(session.scheduled_start);
      const weekStart = startOfWeek(sessionDate, { weekStartsOn: 1 });
      const weekKey = format(weekStart, 'yyyy-MM-dd');
      
      if (!weeks.has(weekKey)) {
        weeks.set(weekKey, {
          week: format(weekStart, 'MMM d'),
          scheduled_hours: 0,
          actual_hours: 0,
          completed: 0,
          total: 0
        });
      }
      
      const week = weeks.get(weekKey);
      
      // Calculate scheduled duration
      const scheduledDuration = (new Date(session.scheduled_end) - new Date(session.scheduled_start)) / (1000 * 60 * 60);
      week.scheduled_hours += scheduledDuration;
      
      // Calculate actual duration if completed
      if (session.completed && session.actual_start && session.actual_end) {
        const actualDuration = (new Date(session.actual_end) - new Date(session.actual_start)) / (1000 * 60 * 60);
        week.actual_hours += actualDuration;
        week.completed += 1;
      }
      
      week.total += 1;
    });
    
    return Array.from(weeks.values())
      .sort((a, b) => new Date(a.week) - new Date(b.week))
      .slice(-6);
  }, [sessions]);

  // Calculate daily data based on selected date range
  const dailyData = useMemo(() => {
    if (!sessions || sessions.length === 0) return [];

    let days = [];
    const now = new Date();
    
    if (dateRange === '7days') {
      days = eachDayOfInterval({ start: subDays(now, 6), end: now });
    } else if (dateRange === '30days') {
      days = eachDayOfInterval({ start: subDays(now, 29), end: now });
    } else {
      days = eachDayOfInterval({ start: subDays(now, 89), end: now });
    }

    const dailyMap = new Map();
    
    days.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      dailyMap.set(dayKey, {
        date: format(day, 'MMM d'),
        scheduled_hours: 0,
        actual_hours: 0,
        completed: 0,
        total: 0
      });
    });

    sessions.forEach(session => {
      const sessionDate = format(new Date(session.scheduled_start), 'yyyy-MM-dd');
      if (dailyMap.has(sessionDate)) {
        const day = dailyMap.get(sessionDate);
        
        // Scheduled duration
        const scheduledDuration = (new Date(session.scheduled_end) - new Date(session.scheduled_start)) / (1000 * 60 * 60);
        day.scheduled_hours += scheduledDuration;
        
        // Actual duration if completed
        if (session.completed && session.actual_start && session.actual_end) {
          const actualDuration = (new Date(session.actual_end) - new Date(session.actual_start)) / (1000 * 60 * 60);
          day.actual_hours += actualDuration;
          day.completed += 1;
        }
        
        day.total += 1;
      }
    });

    return Array.from(dailyMap.values());
  }, [sessions, dateRange]);

  // Calculate course distribution from actual sessions
  const courseDistribution = useMemo(() => {
    if (!sessions || sessions.length === 0) return [];

    const courseMap = new Map();
    
    sessions.forEach(session => {
      const courseName = session.course?.name;
      if (!courseName) return;
      
      const scheduledDuration = (new Date(session.scheduled_end) - new Date(session.scheduled_start)) / (1000 * 60 * 60);
      const actualDuration = session.completed && session.actual_start && session.actual_end
        ? (new Date(session.actual_end) - new Date(session.actual_start)) / (1000 * 60 * 60)
        : 0;
      
      if (!courseMap.has(courseName)) {
        courseMap.set(courseName, {
          name: courseName,
          scheduled_hours: 0,
          actual_hours: 0,
          color: session.course?.color || '#3B82F6',
          sessions: 0,
          completed: 0
        });
      }
      
      const course = courseMap.get(courseName);
      course.scheduled_hours += scheduledDuration;
      course.actual_hours += actualDuration;
      course.sessions += 1;
      if (session.completed) course.completed += 1;
    });

    return Array.from(courseMap.values())
      .sort((a, b) => b.actual_hours - a.actual_hours);
  }, [sessions]);

  // Chart data for study hours (shows scheduled vs actual)
  const studyHoursData = useMemo(() => ({
    labels: dailyData.map(d => d.date),
    datasets: [
      {
        label: 'Scheduled Hours',
        data: dailyData.map(d => Number(d.scheduled_hours.toFixed(1))),
        borderColor: 'rgb(156, 163, 175)',
        backgroundColor: 'rgba(156, 163, 175, 0.2)',
        borderDash: [5, 5],
        tension: 0.4,
        fill: false,
        pointRadius: 3,
        pointBackgroundColor: 'rgb(156, 163, 175)'
      },
      {
        label: 'Actual Study Hours',
        data: dailyData.map(d => Number(d.actual_hours.toFixed(1))),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  }), [dailyData]);

  // Chart data for completion rate
  const completionRateData = useMemo(() => ({
    labels: dailyData.map(d => d.date),
    datasets: [{
      label: 'Completion Rate (%)',
      data: dailyData.map(d => d.total > 0 ? Number(((d.completed / d.total) * 100).toFixed(1)) : 0),
      borderColor: 'rgb(34, 197, 94)',
      backgroundColor: 'rgba(34, 197, 94, 0.2)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: 'rgb(34, 197, 94)',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6
    }]
  }), [dailyData]);

  // Course distribution data
  const courseData = useMemo(() => ({
    labels: courseDistribution.map(c => c.name.length > 20 ? c.name.substring(0, 20) + '...' : c.name),
    datasets: [{
      data: courseDistribution.map(c => Number(c.actual_hours.toFixed(1))),
      backgroundColor: courseDistribution.map(c => c.color),
      borderColor: '#fff',
      borderWidth: 2,
      hoverOffset: 10
    }]
  }), [courseDistribution]);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          boxWidth: 12,
          padding: 10,
          font: { size: 11 },
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#374151'
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.raw;
            const total = context.dataset.data.reduce((a, b) => a + parseFloat(b), 0);
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${label}: ${value} hrs (${percentage}%)`;
          }
        },
        backgroundColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#fff',
        titleColor: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
        bodyColor: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
      }
    }
  }), []);

  const lineOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
          usePointStyle: true,
          boxWidth: 8
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#fff',
        titleColor: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
        bodyColor: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Hours',
          font: { weight: 'bold', size: 12 },
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
        },
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151',
          stepSize: 2
        }
      },
      x: {
        ticks: {
          maxRotation: 45,
          minRotation: 45,
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        },
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        }
      }
    }
  }), []);

  const barOptions = useMemo(() => ({
    ...lineOptions,
    plugins: {
      ...lineOptions.plugins,
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.raw} hours`;
          }
        }
      }
    }
  }), [lineOptions]);

  // Calculate trend from actual data
  const getTrend = useCallback((data) => {
    if (!data || data.length < 2) return { direction: 'stable', change: 0 };
    const recent = data[data.length - 1];
    const previous = data[data.length - 2];
    const change = recent - previous;
    if (change > 0) return { direction: 'up', change: Math.abs(change).toFixed(1) };
    if (change < 0) return { direction: 'down', change: Math.abs(change).toFixed(1) };
    return { direction: 'stable', change: 0 };
  }, []);

  const hoursTrend = getTrend(dailyData.map(d => d.actual_hours));
  const completionTrend = getTrend(dailyData.map(d => d.total > 0 ? (d.completed / d.total) * 100 : 0));

  // Generate AI-powered insight based on actual data
  const getAIInsight = useCallback(() => {
    if (!metrics || metrics.total_sessions === 0) {
      return "Complete your first study session to get personalized AI insights about your productivity patterns.";
    }
    
    const completionRate = metrics.completion_rate || 0;
    const totalHours = metrics.total_study_hours || 0;
    const totalSessions = metrics.total_sessions || 0;
    const completedSessions = metrics.completed_sessions || 0;
    
    if (completedSessions === 0) {
      return `You have ${totalSessions} study sessions planned. Focus on completing one session at a time. Start with a 25-minute session today to build momentum! 🌱`;
    } else if (completionRate >= 0.8) {
      return `Excellent work! You've completed ${(completionRate * 100).toFixed(0)}% of your ${totalSessions} study sessions, totaling ${totalHours.toFixed(1)} hours. Your consistency is paying off! Keep up the great work! 🎉`;
    } else if (completionRate >= 0.6) {
      return `Good progress! You've completed ${(completionRate * 100).toFixed(0)}% of your ${totalSessions} sessions (${totalHours.toFixed(1)} hours). To improve, try breaking sessions into shorter, focused blocks. You're on the right track! 💪`;
    } else if (completionRate >= 0.4) {
      return `You've completed ${(completionRate * 100).toFixed(0)}% of your ${totalSessions} study sessions. Try scheduling sessions during your peak energy hours to boost completion. Keep going! 📚`;
    } else {
      return `You've completed ${completedSessions} of ${totalSessions} sessions (${totalHours.toFixed(1)} hours). Focus on completing one session at a time. Small, consistent efforts lead to big results. You can do this! 🌟`;
    }
  }, [metrics]);

  const isLoading = metricsLoading || sessionsLoading;

  if (isLoading) {
    return <LoadingSpinner message="Loading productivity data..." fullScreen />;
  }

  const hasData = sessions && sessions.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Productivity Report</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Track your study habits, completion rates, and overall productivity
        </p>
        {user && (
          <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Learning style: <span className="font-medium capitalize">{user.learning_style || 'reading'}</span>
          </div>
        )}
      </div>

      {/* Date Range Selector */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: '7days', label: 'Last 7 Days' },
          { value: '30days', label: 'Last 30 Days' },
          { value: '90days', label: 'Last 90 Days' }
        ].map(option => (
          <button
            key={option.value}
            onClick={() => setDateRange(option.value)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              dateRange === option.value
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {!hasData ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <Brain className="w-10 h-10 text-blue-500" />
            </div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Study Data Yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6">
            Start by generating a study schedule and completing sessions. Your productivity metrics will appear here.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => window.location.href = '/schedule'}
              className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Generate Schedule
            </button>
            <button
              onClick={() => window.location.href = '/courses'}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Target className="w-4 h-4 mr-2" />
              Add Courses
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard
              icon={<Clock className="w-6 h-6" />}
              title="Total Study Hours"
              value={metrics?.total_study_hours?.toFixed(1) || '0'}
              unit="hrs"
              trend={hoursTrend}
              color="blue"
            />
            <MetricCard
              icon={<CheckCircle2 className="w-6 h-6" />}
              title="Completion Rate"
              value={metrics?.completion_rate ? (metrics.completion_rate * 100).toFixed(0) : '0'}
              unit="%"
              trend={completionTrend}
              color="green"
            />
            <MetricCard
              icon={<Target className="w-6 h-6" />}
              title="Total Sessions"
              value={metrics?.total_sessions?.toString() || '0'}
              subtitle="scheduled"
              color="purple"
            />
            <MetricCard
              icon={<Award className="w-6 h-6" />}
              title="Completed"
              value={metrics?.completed_sessions?.toString() || '0'}
              subtitle={`of ${metrics?.total_sessions || 0}`}
              color="orange"
            />
          </div>

          {/* Main Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Study Hours Chart */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-5 h-5 text-blue-500" />
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Study Hours
                    </h2>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setChartType('line')}
                      className={`p-1.5 rounded ${chartType === 'line' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'text-gray-400'}`}
                    >
                      <LineChart className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('bar')}
                      className={`p-1.5 rounded ${chartType === 'bar' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'text-gray-400'}`}
                    >
                      <BarChart3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="h-[300px]">
                  {chartType === 'line' ? (
                    <Line data={studyHoursData} options={lineOptions} />
                  ) : (
                    <Bar data={studyHoursData} options={barOptions} />
                  )}
                </div>
              </div>
            </div>

            {/* Completion Rate Chart */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Completion Rate Trend
                  </h2>
                </div>
              </div>
              <div className="p-6">
                <div className="h-[300px]">
                  <Line data={completionRateData} options={lineOptions} />
                </div>
              </div>
            </div>
          </div>

          {/* Second Row Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Course Distribution */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-2">
                  <PieChart className="w-5 h-5 text-purple-500" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Study Time by Course
                  </h2>
                </div>
              </div>
              <div className="p-6">
                {courseDistribution.length > 0 && courseDistribution.some(c => c.actual_hours > 0) ? (
                  <div className="h-[300px]">
                    <Doughnut data={courseData} options={doughnutOptions} />
                  </div>
                ) : (
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="text-center">
                      <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500 dark:text-gray-400">No completed study hours yet</p>
                      <p className="text-sm text-gray-400 mt-1">Complete study sessions to see distribution</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Weekly Summary */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-orange-500" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Weekly Summary
                  </h2>
                </div>
              </div>
              <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[400px] overflow-y-auto">
                {weeklyData.length > 0 ? (
                  weeklyData.map((week, idx) => (
                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Week of {week.week}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {week.completed}/{week.total} sessions completed
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-gray-900 dark:text-white">
                          {week.actual_hours.toFixed(1)} / {week.scheduled_hours.toFixed(1)} hrs
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {week.total > 0 ? Math.round((week.completed / week.total) * 100) : 0}% complete
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400">No weekly data available</p>
                    <p className="text-sm text-gray-400 mt-1">Complete study sessions to see weekly progress</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI-Powered Insights Section */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow">
                <Sparkles className="w-5 h-5 text-purple-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1 flex items-center">
                  <Brain className="w-4 h-4 mr-1 text-purple-500" />
                  AI-Powered Insight
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  {getAIInsight()}
                </p>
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
        </>
      )}
    </div>
  );
};

// Metric Card Component
const MetricCard = ({ icon, title, value, unit, trend, subtitle, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600',
  };

  const TrendIcon = () => {
    if (!trend) return null;
    if (trend.direction === 'up') return <ArrowUp className="w-3 h-3 text-green-500" />;
    if (trend.direction === 'down') return <ArrowDown className="w-3 h-3 text-red-500" />;
    return <Minus className="w-3 h-3 text-gray-400" />;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        {trend && (
          <div className="flex items-center space-x-1 text-xs">
            <TrendIcon />
            <span className={trend.direction === 'up' ? 'text-green-600' : trend.direction === 'down' ? 'text-red-600' : 'text-gray-500'}>
              {trend.change > 0 && '+'}{trend.change}
            </span>
          </div>
        )}
      </div>
      <div>
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
          {value}{unit && <span className="text-sm ml-1 font-normal text-gray-500">{unit}</span>}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{title}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};

export default ProductivityReport;