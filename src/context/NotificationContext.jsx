import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { notificationsAPI } from "../api/api";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

const POLL_INTERVAL = 30_000; // 30 seconds

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const pollRef = useRef(null);

  // ─── Fetch unread count ────────────────────────────────────────────────────
  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationsAPI.getUnreadCount();
      setUnreadCount(res.data.unreadCount);
    } catch {
      // Silently ignore polling errors
    }
  }, [user]);

  // ─── Fetch notifications list ──────────────────────────────────────────────
  const fetchNotifications = useCallback(
    async (params = {}) => {
      if (!user) return;
      setLoading(true);
      try {
        const res = await notificationsAPI.getAll({
          page: 1,
          limit: 20,
          sortBy: "createdAt",
          sortOrder: "desc",
          ...params,
        });
        setNotifications(res.data || []);
        if (res.meta) setMeta(res.meta);
      } catch {
        // Ignore — will retry on next fetch
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  // ─── Mark single notification as read (optimistic) ─────────────────────────
  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await notificationsAPI.markAsRead(id);
    } catch {
      // Revert on error — refetch
      fetchUnreadCount();
      fetchNotifications();
    }
  }, [fetchUnreadCount, fetchNotifications]);

  // ─── Mark all as read (optimistic) ─────────────────────────────────────────
  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationsAPI.markAllAsRead();
    } catch {
      fetchUnreadCount();
      fetchNotifications();
    }
  }, [fetchUnreadCount, fetchNotifications]);

  // ─── Delete notification (optimistic) ──────────────────────────────────────
  const deleteNotification = useCallback(
    async (id) => {
      const prev = notifications;
      const target = notifications.find((n) => n.id === id);

      setNotifications((list) => list.filter((n) => n.id !== id));
      if (target && !target.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }

      try {
        await notificationsAPI.delete(id);
      } catch {
        setNotifications(prev);
        fetchUnreadCount();
      }
    },
    [notifications, fetchUnreadCount],
  );

  // ─── Load more (pagination) ────────────────────────────────────────────────
  const loadMore = useCallback(async () => {
    if (meta.page >= meta.totalPages) return;
    try {
      const res = await notificationsAPI.getAll({
        page: meta.page + 1,
        limit: meta.limit,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      setNotifications((prev) => [...prev, ...(res.data || [])]);
      if (res.meta) setMeta(res.meta);
    } catch {
      // Ignore
    }
  }, [meta]);

  // ─── Polling logic ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    // Initial fetch
    fetchUnreadCount();
    fetchNotifications();

    // Start polling
    const startPolling = () => {
      pollRef.current = setInterval(fetchUnreadCount, POLL_INTERVAL);
    };

    const stopPolling = () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    startPolling();

    // Pause when tab is hidden
    const handleVisibility = () => {
      if (document.hidden) {
        stopPolling();
      } else {
        fetchUnreadCount();
        startPolling();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user, fetchUnreadCount, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        meta,
        fetchNotifications,
        fetchUnreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        loadMore,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
