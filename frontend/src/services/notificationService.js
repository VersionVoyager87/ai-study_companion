// frontend/src/services/notificationService.js
import api from './api';

export const notificationService = {
    // Get user's notifications - USING /list endpoint
    getNotifications: async (limit = 20, unreadOnly = false) => {
        try {
            const response = await api.get(`/notifications/list?limit=${limit}&unread_only=${unreadOnly}`);
            return response.data;
        } catch (error) {
            console.error('Error in getNotifications:', error);
            return [];
        }
    },
    
    // Get unread count
    getUnreadCount: async () => {
        try {
            const response = await api.get('/notifications/unread-count');
            return response.data?.count || 0;
        } catch (error) {
            console.error('Error in getUnreadCount:', error);
            return 0;
        }
    },
    
    // Mark as read
    markAsRead: async (notificationId) => {
        const response = await api.post(`/notifications/${notificationId}/read`);
        return response.data;
    },
    
    // Mark all as read
    markAllAsRead: async () => {
        const response = await api.post('/notifications/read-all');
        return response.data;
    },
    
    // Delete notification
    deleteNotification: async (notificationId) => {
        const response = await api.delete(`/notifications/${notificationId}`);
        return response.data;
    },
    
    // Get preferences
    getPreferences: async () => {
        try {
            const response = await api.get('/notifications/preferences');
            return response.data;
        } catch (error) {
            console.error('Error in getPreferences:', error);
            return {
                study_reminders: true,
                ai_recommendations: true,
                schedule_updates: true,
                achievements: true,
                email_notifications: false
            };
        }
    },
    
    // Update preferences
    updatePreferences: async (preferences) => {
        const response = await api.put('/notifications/preferences', preferences);
        return response.data;
    }
};