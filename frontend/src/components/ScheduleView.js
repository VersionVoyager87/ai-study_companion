import React, { useState, useMemo } from 'react';
import Calendar from 'react-calendar';
import { useSchedule } from '../hooks/useSchedule';
import { useStudy } from '../context/StudyContext';
// import { useAuth } from '../hooks/useAuth'; // Unused
import { format, isToday, addDays, startOfWeek, endOfWeek, isSameDay } from 'date-fns';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  CheckCircle2, 
  Trash2, 
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Target,
  Brain,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';
import 'react-calendar/dist/Calendar.css';
import './ScheduleView.css';

const ScheduleView = () => {
  const { sessions, updateSession, deleteSession, generateSchedule, loading: scheduleLoading } = useSchedule();
  const { courses, fetchCourses } = useStudy();
  // const { user } = useAuth(); // Unused
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showGenerate, setShowGenerate] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState('day');
  const [completingSession, setCompletingSession] = useState(null);

  // Filter sessions for selected date
  const sessionsForSelectedDate = useMemo(() => {
    return sessions?.filter(s => 
      format(new Date(s.scheduled_start), 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
    ) || [];
  }, [sessions, selectedDate]);

  // Get week view sessions
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekSessions = useMemo(() => {
    return sessions?.filter(s => {
      const sessionDate = new Date(s.scheduled_start);
      return sessionDate >= weekStart && sessionDate <= weekEnd;
    }) || [];
  }, [sessions, weekStart, weekEnd]);

  const handleComplete = async (session) => {
  setCompletingSession(session.id);
  
  // Use the scheduled start and end times as the actual times
  // This ensures proper duration calculation
  const scheduledStart = new Date(session.scheduled_start);
  const scheduledEnd = new Date(session.scheduled_end);
  
  try {
    await updateSession(session.id, { 
      completed: true, 
      actual_start: scheduledStart.toISOString(), 
      actual_end: scheduledEnd.toISOString() 
    });
    toast.success('Session marked as complete!');
  } catch (error) {
    toast.error('Failed to mark session as complete');
    console.error('Error completing session:', error);
  } finally {
    setCompletingSession(null);
  }
};

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this study session? This action cannot be undone.')) {
      try {
        await deleteSession(id);
        toast.success('Session deleted successfully');
      } catch (error) {
        toast.error('Failed to delete session');
        console.error('Error deleting session:', error);
      }
    }
  };

  const handleGenerate = async () => {
    if (!courses || courses.length === 0) {
      toast.error('Please add courses before generating a schedule');
      return;
    }

    setIsGenerating(true);
    try {
      const start = new Date();
      const end = addDays(start, 7);
      await generateSchedule(start.toISOString(), end.toISOString());
      toast.success('AI schedule generated successfully!');
      setShowGenerate(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate schedule');
      console.error('Error generating schedule:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Time slots for day view
  const timeSlots = Array.from({ length: 12 }, (_, i) => i + 8);

  const getSessionForTimeSlot = (hour) => {
    return sessionsForSelectedDate.find(s => {
      const sessionHour = new Date(s.scheduled_start).getHours();
      return sessionHour === hour;
    });
  };

  const getCompletionStats = () => {
    const total = sessionsForSelectedDate.length;
    const completed = sessionsForSelectedDate.filter(s => s.completed).length;
    const percentage = total > 0 ? (completed / total) * 100 : 0;
    return { total, completed, percentage };
  };

  const stats = getCompletionStats();
  const hasCourses = courses && courses.length > 0;

  if (scheduleLoading) {
    return <LoadingSpinner message="Loading your schedule..." fullScreen />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Study Schedule</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Plan and track your study sessions with AI-powered scheduling
          </p>
        </div>
        <button
          onClick={() => setShowGenerate(true)}
          disabled={!hasCourses}
          className={`inline-flex items-center px-5 py-2.5 rounded-xl font-medium transition-all duration-300 ${
            hasCourses
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg hover:-translate-y-0.5'
              : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Generate AI Schedule
        </button>
      </div>

      {/* No Courses Warning */}
      {!hasCourses && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                No courses added yet
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                Add your courses first to generate an AI-powered study schedule.
              </p>
              <button
                onClick={() => window.location.href = '/courses'}
                className="mt-2 text-sm text-yellow-700 dark:text-yellow-400 underline hover:no-underline"
              >
                Go to Course Management ???????????????????
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Toggle */}
      {sessions && sessions.length > 0 && (
        <div className="flex gap-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
          <button
            onClick={() => setViewMode('day')}
            className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
              viewMode === 'day'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Day View
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
              viewMode === 'week'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Week View
          </button>
        </div>
      )}

      {/* Empty State */}
      {(!sessions || sessions.length === 0) && hasCourses && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
              <Brain className="w-10 h-10 text-purple-500" />
            </div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No study sessions yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6">
            Generate an AI-powered study schedule to optimize your learning time.
          </p>
          <button
            onClick={() => setShowGenerate(true)}
            className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate AI Schedule
          </button>
        </div>
      )}

      {/* Main Content */}
      {sessions && sessions.length > 0 && (
        <>
          {viewMode === 'day' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Calendar */}
              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4">
                  <Calendar
                    onChange={setSelectedDate}
                    value={selectedDate}
                    className="w-full border-0"
                    tileClassName={({ date, view }) => {
                      if (view !== 'month') return null;
                      const hasSession = sessions?.some(s => 
                        format(new Date(s.scheduled_start), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
                      );
                      const isTodayDate = isToday(date);
                      return `${hasSession ? 'has-session' : ''} ${isTodayDate ? 'react-calendar__tile--now' : ''}`;
                    }}
                  />
                </div>
              </div>

              {/* Day Schedule */}
              <div className="lg:col-span-2">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <CalendarIcon className="w-5 h-5 text-blue-500" />
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                        </h2>
                      </div>
                      {stats.total > 0 && (
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {stats.completed} / {stats.total} completed
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-gray-700 max-h-[600px] overflow-y-auto">
                    {timeSlots.map(hour => {
                      const session = getSessionForTimeSlot(hour);
                      const isPast = new Date().getHours() > hour && 
                        format(new Date(), 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                      
                      return (
                        <div key={hour} className={`flex hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${isPast ? 'opacity-50' : ''}`}>
                          <div className="w-24 py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 border-r border-gray-100 dark:border-gray-700">
                            {hour}:00
                          </div>
                          <div className="flex-1 py-2 px-4">
                            {session ? (
                              <SessionCard
                                session={session}
                                onComplete={() => handleComplete(session)}
                                onDelete={() => handleDelete(session.id)}
                                isCompleting={completingSession === session.id}
                              />
                            ) : (
                              <div className="h-full flex items-center text-sm text-gray-400 dark:text-gray-500 italic">
                                Free time
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {sessionsForSelectedDate.length === 0 && (
                    <div className="p-12 text-center">
                      <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500 dark:text-gray-400">No sessions scheduled for this day</p>
                      <button
                        onClick={() => setShowGenerate(true)}
                        className="mt-3 inline-flex items-center text-blue-500 hover:text-blue-600 text-sm font-medium"
                      >
                        <Sparkles className="w-3 h-3 mr-1" />
                        Generate a schedule
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <WeekView
              weekStart={weekStart}
              weekEnd={weekEnd}
              weekSessions={weekSessions}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
              onComplete={handleComplete}
              onDelete={handleDelete}
              completingSession={completingSession}
            />
          )}
        </>
      )}

      {/* Generate Schedule Modal */}
      {showGenerate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-2">
                <Brain className="w-6 h-6 text-purple-500" />
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">AI Schedule Generator</h3>
              </div>
              <button
                onClick={() => setShowGenerate(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Our AI will create a personalized study schedule for the next 7 days based on your {courses?.length || 0} course(s).
            </p>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg mb-4">
              <div className="flex items-center space-x-2 text-sm text-blue-600 dark:text-blue-400">
                <Target className="w-4 h-4" />
                <span>Optimized for maximum productivity</span>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowGenerate(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !hasCourses}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Schedule
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Session Card Component
const SessionCard = ({ session, onComplete, onDelete, isCompleting }) => {
  const startTime = format(new Date(session.scheduled_start), 'h:mm a');
  const endTime = format(new Date(session.scheduled_end), 'h:mm a');
  const duration = (new Date(session.scheduled_end) - new Date(session.scheduled_start)) / (1000 * 60 * 60);

  return (
    <div className={`p-3 rounded-lg transition-all ${session.completed ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className={`w-2 h-2 rounded-full ${session.completed ? 'bg-green-500' : 'bg-blue-500'}`}></span>
            <h4 className="font-medium text-gray-900 dark:text-white">{session.course?.name || 'Study Session'}</h4>
          </div>
          <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>{startTime} - {endTime}</span>
            </div>
            <span>({duration} hour{duration !== 1 ? 's' : ''})</span>
          </div>
        </div>
        {!session.completed && (
          <div className="flex items-center space-x-2">
            <button
              onClick={onComplete}
              disabled={isCompleting}
              className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors disabled:opacity-50"
              title="Mark as complete"
            >
              {isCompleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
              title="Delete session"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
        {session.completed && (
          <div className="flex items-center space-x-1 text-green-600 dark:text-green-400">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xs font-medium">Completed</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Week View Component
const WeekView = ({ weekStart, weekEnd, weekSessions, selectedDate, onDateSelect, onComplete, onDelete, completingSession }) => {
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDays(weekStart, i));
  }

  const getSessionsForDay = (date) => {
    return weekSessions.filter(s => 
      format(new Date(s.scheduled_start), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
    );
  };

  const goToPreviousWeek = () => onDateSelect(addDays(weekStart, -7));
  const goToNextWeek = () => onDateSelect(addDays(weekStart, 7));

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Week of {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
          </h2>
          <div className="flex gap-2">
            <button onClick={goToPreviousWeek} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={goToNextWeek} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-7 divide-x divide-gray-200 dark:divide-gray-700 overflow-x-auto min-w-[700px]">
        {days.map(day => {
          const daySessions = getSessionsForDay(day);
          const isSelected = isSameDay(day, selectedDate);
          const isTodayDate = isToday(day);
          
          return (
            <div
              key={day.toString()}
              onClick={() => onDateSelect(day)}
              className={`min-h-[300px] cursor-pointer transition-colors ${
                isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className={`p-3 text-center border-b border-gray-200 dark:border-gray-700 ${
                isTodayDate ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white' : ''
              }`}>
                <div className="text-sm font-medium">{format(day, 'EEE')}</div>
                <div className={`text-lg font-semibold ${isTodayDate ? 'text-white' : 'text-gray-900 dark:text-white'}`}>
                  {format(day, 'd')}
                </div>
              </div>
              <div className="p-2 space-y-2 max-h-[250px] overflow-y-auto">
                {daySessions.slice(0, 4).map(session => (
                  <div key={session.id} className="text-xs p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="font-medium truncate">{session.course?.name}</div>
                    <div className="text-gray-500 dark:text-gray-400">
                      {format(new Date(session.scheduled_start), 'h:mm a')}
                    </div>
                    {session.completed && <div className="text-green-500 text-xs mt-1">???????????????? Completed</div>}
                  </div>
                ))}
                {daySessions.length > 4 && (
                  <div className="text-xs text-center text-gray-400">+{daySessions.length - 4} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScheduleView;


