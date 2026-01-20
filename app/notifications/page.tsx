'use client';

import { useEffect, useState, useRef } from 'react';
import { notificationAPI, Notification } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

function NotificationsContent() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'All' | 'Read' | 'Unread'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    fetchInitialNotifications();
    fetchUnreadCount();
  }, [filter]);

  const fetchInitialNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      setNextCursor(null);
      const data = await notificationAPI.list(filter, null);
      setNotifications(data.results);
      setNextCursor(data.next);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to fetch notifications');
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;

    try {
      setLoadingMore(true);
      const url = new URL(nextCursor);
      const cursorParam = url.searchParams.get('cursor');

      if (cursorParam) {
        const data = await notificationAPI.list(filter, cursorParam);
        setNotifications((prev) => [...prev, ...data.results]);
        setNextCursor(data.next);
      }
    } catch (err) {
      console.error('Error loading more notifications:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (loading || !nextCursor) return;

    const options = {
      root: null,
      rootMargin: '20px',
      threshold: 1.0
    };

    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !loadingMore && nextCursor) {
        loadMore();
      }
    }, options);

    const sentinel = document.getElementById('notification-sentinel');
    if (sentinel) {
      observer.current.observe(sentinel);
    }

    return () => {
      if (observer.current) observer.current.disconnect();
    };
  }, [loading, loadingMore, nextCursor, notifications]);

  const fetchUnreadCount = async () => {
    try {
      const data = await notificationAPI.unreadCount();
      setUnreadCount(data.count);
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  };

  const handleMarkRead = async (notificationId: number) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_seen: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await notificationAPI.markRead(notificationId);
      // Background refresh to ensure consistency - we'll just re-fetch the first page/current state to be safe, 
      // but strictly re-fetching might break pagination flow if we don't manage it carefully.
      // For now, let's just stick with optimistic + unread count refresh.
      fetchUnreadCount();
    } catch (err: any) {
      console.error('Error marking notification as read:', err);
      // Revert is complex without full re-fetch. 
      fetchInitialNotifications();
      fetchUnreadCount();
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkingAllRead(true);
      // Optimistic update
      setNotifications((prev) => prev.map((n) => ({ ...n, is_seen: true })));
      setUnreadCount(0);

      await notificationAPI.markAllRead();
      // Background refresh
      fetchUnreadCount();
    } catch (err: any) {
      console.error('Error marking all notifications as read:', err);
      fetchInitialNotifications();
      fetchUnreadCount();
    } finally {
      setMarkingAllRead(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'UNLOCK':
        return '🎉';
      case 'INVITE':
        return '📧';
      case 'INVITE_ACCEPTED':
        return '✅';
      case 'REACTION':
        return '💬';
      case 'REMINDER':
        return '⏰';
      default:
        return '🔔';
    }
  };

  const getNotificationColor = (isSeen: boolean) => {
    if (isSeen) {
      return 'bg-white dark:bg-gray-800';
    }
    return 'bg-green-50 dark:bg-green-900/20';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading notifications...</p>
        </div>
      </div>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20">
            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error</h3>
            <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
            <button
              onClick={fetchInitialNotifications}
              className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const unreadNotifications = notifications.filter((n) => !n.is_seen);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Notifications</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="All">All</option>
              <option value="Unread">Unread</option>
              <option value="Read">Read</option>
            </select>

            {unreadNotifications.length > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={markingAllRead}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {markingAllRead ? 'Marking...' : 'Mark All Read'}
              </button>
            )}
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center shadow dark:bg-gray-800">
            <p className="text-gray-500 dark:text-gray-400">No notifications yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`rounded-lg shadow p-4 ${getNotificationColor(notification.is_seen)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <span className="text-2xl">{getNotificationIcon(notification.notification_type)}</span>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                          {notification.notification_type.replace('_', ' ').toLowerCase()}
                        </h3>
                        {!notification.is_seen && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Unread
                          </span>
                        )}
                      </div>
                      {notification.message && (
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                          {notification.message}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                        {formatDate(notification.created_at)}
                      </p>
                      {notification.capsule && (
                        <Link
                          href={`/capsules/${notification.capsule}`}
                          className="mt-2 inline-block text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                        >
                          View Capsule →
                        </Link>
                      )}
                    </div>
                  </div>
                  {!notification.is_seen && (
                    <button
                      onClick={() => handleMarkRead(notification.id)}
                      className="ml-4 text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Infinite scroll sentinel */}
            {nextCursor && (
              <div id="notification-sentinel" className="flex justify-center mt-6 py-4">
                {loadingMore ? (
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
                ) : (
                  <span className="text-gray-400 text-sm">Loading more...</span>
                )}
              </div>
            )}
          </div>

        )}
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <NotificationsContent />
    </ProtectedRoute>
  );
}
