import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { notificationService } from '../services/notificationService';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const { user, token } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [preferences, setPreferences] = useState({
        study_reminders: true,
        ai_recommendations: true,
        schedule_updates: true,
        achievements: true,
        email_notifications: false
    });

    // Load notifications - FIXED: Use /list endpoint
    const loadNotifications = useCallback(async () => {
        if (!user || !token) return;
        setLoading(true);
        try {
            const data = await notificationService.getNotifications(50);
            setNotifications(data || []);
        } catch (error) {
            console.error('Error loading notifications:', error);
            setNotifications([]);
        } finally {
            setLoading(false);
        }
    }, [user, token]);

    // Load unread count
    const loadUnreadCount = useCallback(async () => {
        if (!user || !token) return;
        try {
            const count = await notificationService.getUnreadCount();
            setUnreadCount(count || 0);
        } catch (error) {
            console.error('Error loading unread count:', error);
            setUnreadCount(0);
        }
    }, [user, token]);

    // Load preferences
    const loadPreferences = useCallback(async () => {
        if (!user || !token) return;
        try {
            const prefs = await notificationService.getPreferences();
            setPreferences(prefs || {
                study_reminders: true,
                ai_recommendations: true,
                schedule_updates: true,
                achievements: true,
                email_notifications: false
            });
        } catch (error) {
            console.error('Error loading preferences:', error);
        }
    }, [user, token]);

    // Mark as read
    const markAsRead = async (notificationId) => {
        try {
            await notificationService.markAsRead(notificationId);
            setNotifications(prev => prev.map(n => 
                n.id === notificationId ? { ...n, is_read: true } : n
            ));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    // Mark all as read
    const markAllAsRead = async () => {
        try {
            await notificationService.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    // Delete notification
    const deleteNotification = async (notificationId) => {
        try {
            await notificationService.deleteNotification(notificationId);
            const deleted = notifications.find(n => n.id === notificationId);
            setNotifications(prev => prev.filter(n => n.id !== notificationId));
            if (deleted && !deleted.is_read) {
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    };

    // Update preferences
    const updatePreferences = async (newPrefs) => {
        try {
            await notificationService.updatePreferences(newPrefs);
            setPreferences(newPrefs);
        } catch (error) {
            console.error('Error updating preferences:', error);
            throw error;
        }
    };

    // Initial load
    useEffect(() => {
        if (user && token) {
            loadNotifications();
            loadUnreadCount();
            loadPreferences();
        } else {
            setNotifications([]);
            setUnreadCount(0);
        }
    }, [user, token, loadNotifications, loadUnreadCount, loadPreferences]);

    // Poll for new notifications every 30 seconds
    useEffect(() => {
        if (!user || !token) return;
        const interval = setInterval(() => {
            loadUnreadCount();
        }, 30000);
        return () => clearInterval(interval);
    }, [user, token, loadUnreadCount]);

    const value = {
        notifications,
        unreadCount,
        loading,
        preferences,
        loadNotifications,
        loadUnreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        updatePreferences
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};