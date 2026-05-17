import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Sidebar from './Sidebar';
import { useSettings } from '../context/SettingsContext';

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { settings } = useSettings();

  return (
    <div className={`flex h-screen overflow-hidden ${settings.darkMode ? 'bg-gray-950' : 'bg-gray-50'}`}>
      {/* Desktop sidebar */}
      <div className="hidden md:block flex-shrink-0">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50">
            <Sidebar collapsed={false} setCollapsed={() => setMobileOpen(false)} />
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="absolute top-4 right-4 z-50 p-2 rounded-xl bg-white/90 text-gray-700"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        {/* Mobile header */}
        <div className={`md:hidden flex items-center gap-3 px-4 h-14 border-b ${
          settings.darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'
        }`}>
          <button onClick={() => setMobileOpen(true)} className={`p-2 rounded-lg ${settings.darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}>
            <Menu size={20} className={settings.darkMode ? 'text-white' : 'text-gray-700'} />
          </button>
          <span className={`text-sm font-bold ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>
            {settings.companyName || 'HR System'}
          </span>
        </div>

        {children}
      </div>
    </div>
  );
}
