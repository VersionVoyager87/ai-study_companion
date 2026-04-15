import React, { useState, useCallback, useMemo } from 'react';
import LoadingSpinner from './LoadingSpinner';
import { useStudy } from '../context/StudyContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  Sparkles, 
  Lightbulb, 
  Target, 
  Clock, 
  BookOpen, 
  Brain,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Loader2,
  ChevronRight,
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Zap,
  Star,
  MessageSquare,
  User,
  GraduationCap
} from 'lucide-react';

const Recommendations = () => {
  const { recommendations, fetchRecommendations } = useStudy();
  const { user, userRole } = useAuth();
  const [loading, setLoading] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(null);

  // Manual refresh - triggers AI recommendation generation
  const handleRefresh = useCallback(async () => {
    if (!user) {
      toast.error('Please log in to get recommendations');
      return;
    }

    setLoading(true);
    try {
      // Call the backend to generate new AI recommendations
      await api.post('/recommendations/generate');
      await fetchRecommendations();
      toast.success('New AI recommendations generated!');
    } catch (error) {
      console.error('Error generating recommendations:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to generate recommendations';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user, fetchRecommendations]);

  // Submit feedback for a recommendation
  const handleFeedback = useCallback(async (recId, feedback) => {
    setSubmittingFeedback(recId);
    try {
      // Send feedback to backend for AI learning
      await api.post(`/recommendations/${recId}/feedback`, { feedback });
      setFeedbackGiven(prev => ({ ...prev, [recId]: feedback }));
      toast.success('Thank you for your feedback!');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setSubmittingFeedback(null);
    }
  }, []);

  // Get icon based on recommendation type
  const getRecommendationIcon = useCallback((type) => {
    switch(type) {
      case 'schedule':
        return <Calendar className="w-5 h-5 text-blue-500" />;
      case 'productivity':
        return <TrendingUp className="w-5 h-5 text-green-500" />;
      case 'content':
        return <BookOpen className="w-5 h-5 text-purple-500" />;
      case 'learning_style':
        return <User className="w-5 h-5 text-indigo-500" />;
      case 'streak':
        return <Zap className="w-5 h-5 text-orange-500" />;
      default:
        return <Lightbulb className="w-5 h-5 text-yellow-500" />;
    }
  }, []);

  // Get card color based on recommendation type
  const getRecommendationColor = useCallback((type) => {
    switch(type) {
      case 'schedule':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
      case 'productivity':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      case 'content':
        return 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800';
      case 'learning_style':
        return 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800';
      case 'streak':
        return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800';
      default:
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
    }
  }, []);

  // Format date for display
  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'Recently';
    const date = new Date(dateString);
    const now = new Date();
    const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    if (diffHours < 48) return 'Yesterday';
    if (diffHours < 168) return `${Math.floor(diffHours / 24)} days ago`;
    return date.toLocaleDateString();
  }, []);

  // Get title based on recommendation type
  const getRecommendationTitle = useCallback((type) => {
    switch(type) {
      case 'schedule':
        return 'ðŸ“… Schedule Optimization';
      case 'productivity':
        return 'âš¡ Productivity Boost';
      case 'content':
        return 'ðŸ“š Content Focus';
      case 'learning_style':
        return 'ðŸŽ¯ Learning Style Insight';
      case 'streak':
        return 'ðŸ”¥ Streak Motivation';
      default:
        return 'ðŸ’¡ AI Insight';
    }
  }, []);

  // Get action items based on recommendation type
  const getActionItems = useCallback((type) => {
    const defaultActions = [
      'Review this recommendation daily',
      'Apply to your next study session',
      'Track your progress'
    ];
    
    switch(type) {
      case 'schedule':
        return [
          'Review your upcoming deadlines',
          'Adjust study times based on this suggestion',
          'Sync with your calendar'
        ];
      case 'productivity':
        return [
          'Try the Pomodoro technique',
          'Take breaks between sessions',
          'Track your focus time'
        ];
      case 'content':
        return [
          'Review related materials',
          'Create summary notes',
          'Practice with quizzes'
        ];
      default:
        return defaultActions;
    }
  }, []);

  // Sort recommendations by date (newest first)
  const sortedRecommendations = useMemo(() => {
    return [...recommendations].sort((a, b) => 
      new Date(b.generated_at) - new Date(a.generated_at)
    );
  }, [recommendations]);

  // Check if user has any recommendations
  const hasRecommendations = recommendations && recommendations.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">AI Recommendations</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Personalized insights to help you study smarter and achieve better results
          </p>
          {userRole && (
            <div className="mt-2 flex items-center space-x-2">
              <span className="text-xs px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full">
                Learning Style: {user?.learning_style || 'reading'}
              </span>
              <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                Role: {userRole}
              </span>
            </div>
          )}
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 hover:-translate-y-0.5"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          {loading ? 'Generating...' : 'Generate New Recommendations'}
        </button>
      </div>

      {/* Recommendations Grid */}
      {!hasRecommendations ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
              <Brain className="w-10 h-10 text-purple-500" />
            </div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Recommendations Yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            Our AI needs data to provide personalized insights. Complete study sessions, add courses, and upload documents to get started.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <span>Complete study sessions</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <BookOpen className="w-4 h-4 text-blue-500" />
              <span>Upload course materials</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Calendar className="w-4 h-4 text-orange-500" />
              <span>Generate study schedules</span>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="mt-6 inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Generate First Recommendations
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sortedRecommendations.map((rec, index) => (
              <div
                key={rec.id}
                className={`group relative bg-white dark:bg-gray-800 rounded-xl shadow-lg border ${getRecommendationColor(rec.type)} hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Card Content */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-white dark:bg-gray-700 shadow-sm">
                        {getRecommendationIcon(rec.type)}
                      </div>
                      <div>
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          {rec.type || 'General'}
                        </span>
                        <div className="flex items-center space-x-2 mt-1">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span className="text-xs text-gray-400">{formatDate(rec.generated_at)}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
                      className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                      aria-label={expandedId === rec.id ? 'Collapse' : 'Expand'}
                    >
                      <ChevronRight className={`w-5 h-5 transition-transform ${expandedId === rec.id ? 'rotate-90' : ''}`} />
                    </button>
                  </div>

                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {getRecommendationTitle(rec.type)}
                  </h3>
                  
                  <p className={`text-gray-600 dark:text-gray-300 leading-relaxed ${expandedId !== rec.id ? 'line-clamp-3' : ''}`}>
                    {rec.content}
                  </p>

                  {/* Expanded Content - AI Action Items */}
                  {expandedId === rec.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                        <div className="flex items-start space-x-2">
                          <Target className="w-4 h-4 text-purple-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Action Items:
                            </p>
                            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                              {getActionItems(rec.type).map((action, idx) => (
                                <li key={idx} className="flex items-start space-x-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                                  <span>{action}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-3 pt-2 text-xs text-gray-400 border-t border-gray-200 dark:border-gray-600">
                              <span className="font-medium">AI Confidence:</span> Based on your recent activity
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Feedback Buttons */}
                  <div className="mt-4 flex items-center justify-end space-x-3">
                    <span className="text-xs text-gray-400">Was this helpful?</span>
                    <button
                      onClick={() => handleFeedback(rec.id, 'useful')}
                      disabled={feedbackGiven[rec.id] || submittingFeedback === rec.id}
                      className={`p-1.5 rounded-lg transition-all ${
                        feedbackGiven[rec.id] === 'useful'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-600'
                          : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-green-500'
                      } disabled:opacity-50`}
                      aria-label="Mark as useful"
                    >
                      {submittingFeedback === rec.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ThumbsUp className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleFeedback(rec.id, 'not_useful')}
                      disabled={feedbackGiven[rec.id] || submittingFeedback === rec.id}
                      className={`p-1.5 rounded-lg transition-all ${
                        feedbackGiven[rec.id] === 'not_useful'
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-600'
                          : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-red-500'
                      } disabled:opacity-50`}
                      aria-label="Mark as not useful"
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Decorative Element */}
                <div className="absolute top-0 right-0 w-20 h-20 overflow-hidden pointer-events-none">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-bl-full"></div>
                </div>
              </div>
            ))}
          </div>

          {/* AI Assistant Section */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl p-6">
            <div className="flex items-start space-x-4">
              <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-md">
                <Brain className="w-6 h-6 text-purple-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                  Your Personal AI Study Assistant
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Our AI analyzes your study patterns, course materials, learning style, and performance to provide personalized recommendations. 
                  The more you use the app, the smarter and more relevant the recommendations become!
                </p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    <span>Based on your learning style</span>
                  </div>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <TrendingUp className="w-3 h-3 text-green-500" />
                    <span>Adapts to your progress</span>
                  </div>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <MessageSquare className="w-3 h-3 text-blue-500" />
                    <span>Personalized insights</span>
                  </div>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <GraduationCap className="w-3 h-3 text-purple-500" />
                    <span>Role-based content</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Recommendations;
