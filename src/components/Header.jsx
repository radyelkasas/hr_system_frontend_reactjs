import { useState } from 'react';
import { Bell, Search, Moon, Sun } from 'lucide-react';
import { format } from 'date-fns';
import { useSettings } from '../context/SettingsContext';

export default function Header({ title, subtitle }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { settings, theme, updateSettings } = useSettings();

  const notifications = [
    { id: 1, text: 'Nour Ahmed submitted a leave request', time: '2 hours ago', unread: true },
    { id: 2, text: 'Payroll for May has been generated', time: '1 day ago', unread: true },
    { id: 3, text: 'New performance review submitted', time: '2 days ago', unread: false },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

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
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-bold text-white rounded-full flex items-center justify-center" style={{ backgroundColor: theme.primary }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className={`absolute right-0 mt-2 w-80 rounded-2xl shadow-xl border z-50 overflow-hidden ${
                  settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                  <div className="px-4 py-3 border-b" style={{ borderColor: settings.darkMode ? '#374151' : '#f3f4f6' }}>
                    <h3 className={`text-sm font-bold ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.map(n => (
                      <div key={n.id} className={`px-4 py-3 border-b last:border-0 ${
                        n.unread
                          ? settings.darkMode ? 'bg-gray-750' : 'bg-blue-50/50'
                          : ''
                      }`} style={{ borderColor: settings.darkMode ? '#374151' : '#f9fafb' }}>
                        <p className={`text-sm ${settings.darkMode ? 'text-gray-200' : 'text-gray-800'}`}>{n.text}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{n.time}</p>
                      </div>
                    ))}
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
