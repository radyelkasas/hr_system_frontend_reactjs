import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, Moon, Sun, Check, CheckCheck, Trash2, X,
  Info, AlertTriangle, CheckCircle, XCircle, ClipboardCheck, RefreshCw,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useSettings } from '../context/SettingsContext';
import { useNotifications } from '../context/NotificationContext';

// Type → icon/color mapping
const TYPE_STYLES = {
  INFO:             { Icon: Info,           color: '#3B82F6' },
  WARNING:          { Icon: AlertTriangle,  color: '#F59E0B' },
  SUCCESS:          { Icon: CheckCircle,    color: '#10B981' },
  ERROR:            { Icon: XCircle,        color: '#EF4444' },
  APPROVAL_REQUEST: { Icon: ClipboardCheck, color: '#8B5CF6' },
  STATUS_UPDATE:    { Icon: RefreshCw,      color: '#06B6D4' },
};

function formatBadgeCount(count) {
  if (count <= 0) return '';
  if (count > 99) return '99+';
  return count.toString();
}

function formatTime(isoString) {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    // Use relative time for < 7 days, otherwise absolute
    if (diffMs < 7 * 24 * 60 * 60 * 1000) {
      return formatDistanceToNow(date, { addSuffix: true });
    }
    return format(date, 'MMM d, yyyy');
  } catch {
    return '';
  }
}

export default function Header({ title, subtitle }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { settings, theme, updateSettings } = useSettings();
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const badge = formatBadgeCount(unreadCount);

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
      setShowNotifications(false);
    }
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    deleteNotification(id);
  };

  return (
    <div className={`sticky top-0 z-20 backdrop-blur-xl border-b px-6 py-3 ${
      settings.darkMode
        ? 'bg-gray-900/95 border-gray-800'
        : 'bg-white/95 border-gray-100'
    }`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-lg font-bold ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>{title}</h2>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-3">

          {/* Dark mode toggle */}
          <button
            onClick={() => updateSettings({ darkMode: !settings.darkMode })}
            className={`p-2 rounded-xl transition-all ${
              settings.darkMode
                ? 'text-yellow-400 hover:bg-gray-800'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {settings.darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Date */}
          <span className="text-xs text-gray-500 hidden md:block">
            {format(new Date(), 'EEE, MMM d yyyy')}
          </span>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative p-2 rounded-xl transition-all ${
                settings.darkMode ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Bell size={18} />
              {badge && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 text-[10px] font-bold text-white rounded-full flex items-center justify-center px-1"
                  style={{ backgroundColor: theme.primary }}
                >
                  {badge}
                </span>
              )}
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className={`absolute right-0 mt-2 w-96 rounded-2xl shadow-xl border z-50 overflow-hidden ${
                  settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                  {/* Header */}
                  <div className={`px-4 py-3 border-b flex items-center justify-between ${
                    settings.darkMode ? 'border-gray-700' : 'border-gray-100'
                  }`}>
                    <h3 className={`text-sm font-bold ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>
                      Notifications
                      {unreadCount > 0 && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          {unreadCount} unread
                        </span>
                      )}
                    </h3>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="flex items-center gap-1 text-xs font-medium hover:opacity-80 transition-opacity"
                        style={{ color: theme.primary }}
                        title="Mark all as read"
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* List */}
                  <div className="max-h-80 overflow-y-auto">
                    {loading && notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <div className="w-6 h-6 border-2 border-gray-300 border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-xs text-gray-500 mt-2">Loading...</p>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <Bell size={24} className="mx-auto text-gray-300 mb-2" />
                        <p className={`text-sm ${settings.darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          No notifications yet
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const style = TYPE_STYLES[n.type] || TYPE_STYLES.INFO;
                        const TypeIcon = style.Icon;

                        return (
                          <div
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`group px-4 py-3 border-b last:border-0 transition-colors ${
                              n.link ? 'cursor-pointer' : ''
                            } ${
                              !n.isRead
                                ? settings.darkMode
                                  ? 'bg-gray-750/50'
                                  : 'bg-blue-50/40'
                                : settings.darkMode
                                  ? 'hover:bg-gray-750/30'
                                  : 'hover:bg-gray-50'
                            }`}
                            style={{ borderColor: settings.darkMode ? '#374151' : '#f3f4f6' }}
                          >
                            <div className="flex gap-3">
                              {/* Type icon */}
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                                style={{ backgroundColor: `${style.color}15`, color: style.color }}
                              >
                                <TypeIcon size={16} />
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className={`text-sm leading-snug ${
                                    !n.isRead ? 'font-semibold' : 'font-normal'
                                  } ${settings.darkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                                    {n.title}
                                  </p>

                                  {/* Actions */}
                                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {!n.isRead && (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }}
                                        className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                        title="Mark as read"
                                      >
                                        <Check size={12} className="text-gray-500" />
                                      </button>
                                    )}
                                    <button
                                      onClick={(e) => handleDelete(e, n.id)}
                                      className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                                      title="Delete"
                                    >
                                      <Trash2 size={12} className="text-gray-400 hover:text-red-500" />
                                    </button>
                                  </div>
                                </div>

                                {n.message && (
                                  <p className={`text-xs mt-0.5 line-clamp-2 ${
                                    settings.darkMode ? 'text-gray-400' : 'text-gray-500'
                                  }`}>
                                    {n.message}
                                  </p>
                                )}

                                <p className="text-[11px] text-gray-400 mt-1">
                                  {formatTime(n.createdAt)}
                                </p>
                              </div>

                              {/* Unread indicator */}
                              {!n.isRead && (
                                <div
                                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                                  style={{ backgroundColor: theme.primary }}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
