import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Clock, TrendingUp, DollarSign,
  CalendarDays, Building2, FileSpreadsheet, BarChart2,
  Shield, Settings, LogOut, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

const allLinks = [
  { to: '/',             icon: LayoutDashboard, label: 'Dashboard',   roles: ['super_admin', 'hr_admin', 'hr_manager', 'dept_manager', 'finance', 'employee', 'viewer'] },
  { to: '/employees',    icon: Users,           label: 'Employees',   roles: ['super_admin', 'hr_admin', 'hr_manager', 'dept_manager', 'viewer'] },
  { to: '/attendance',   icon: Clock,           label: 'Attendance',  roles: ['super_admin', 'hr_admin', 'hr_manager', 'dept_manager', 'employee', 'viewer'] },
  { to: '/performance',  icon: TrendingUp,      label: 'Performance', roles: ['super_admin', 'hr_admin', 'hr_manager', 'dept_manager', 'viewer'] },
  { to: '/payroll',      icon: DollarSign,      label: 'Payroll',     roles: ['super_admin', 'hr_admin', 'finance', 'viewer'] },
  { to: '/leaves',       icon: CalendarDays,    label: 'Leaves',      roles: ['super_admin', 'hr_admin', 'hr_manager', 'dept_manager', 'employee', 'viewer'] },
  { to: '/departments',  icon: Building2,       label: 'Departments', roles: ['super_admin', 'hr_admin', 'viewer'] },
  { to: '/forms',        icon: FileSpreadsheet, label: 'Forms',       roles: ['super_admin', 'hr_admin'] },
  { to: '/roles',        icon: Shield,          label: 'Roles',       roles: ['super_admin', 'hr_admin'] },
  { to: '/reports',      icon: BarChart2,       label: 'Reports',     roles: ['super_admin', 'hr_admin', 'hr_manager', 'finance', 'viewer'] },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const { settings, theme } = useSettings();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleLabels = { super_admin: 'Super Admin', hr_admin: 'HR Admin', hr_manager: 'HR Manager', dept_manager: 'Dept Manager', finance: 'Finance Officer', employee: 'Employee', viewer: 'Viewer' };

  // Filter links based on user role
  const links = allLinks.filter(link => !user?.role || link.roles.includes(user.role));

  // Settings link only for super_admin
  const showSettings = user?.role === 'super_admin';

  return (
    <aside
      className={`h-screen flex flex-col border-r transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-64'
      } ${settings.darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 h-16 border-b ${settings.darkMode ? 'border-gray-800' : 'border-gray-100'} flex-shrink-0`}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: theme.primary }}>
          <Building2 size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className={`text-sm font-bold truncate ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>
              {settings.companyName || 'HR System'}
            </h1>
            <p className="text-[10px] text-gray-500 truncate">HR Management</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? 'text-white'
                  : `${settings.darkMode ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
              } ${collapsed ? 'justify-center px-0' : ''}`
            }
            style={({ isActive }) => isActive ? { backgroundColor: theme.primary } : {}}
          >
            <link.icon size={18} className="flex-shrink-0" />
            {!collapsed && <span className="truncate">{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className={`border-t ${settings.darkMode ? 'border-gray-800' : 'border-gray-100'} p-2 space-y-1`}>
        {showSettings && (
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'text-white'
                  : `${settings.darkMode ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
              } ${collapsed ? 'justify-center px-0' : ''}`
            }
            style={({ isActive }) => isActive ? { backgroundColor: theme.primary } : {}}
          >
            <Settings size={18} />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        )}

        {!collapsed && user && (
          <div className={`flex items-center gap-3 px-3 py-2 rounded-xl ${settings.darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ backgroundColor: user.avatarColor || theme.primary }}>
              {user.avatar || user.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-semibold truncate ${settings.darkMode ? 'text-white' : 'text-gray-900'}`}>{user.name}</p>
              <p className="text-[10px] text-gray-500 truncate">{roleLabels[user.role] || user.role}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            settings.darkMode ? 'text-red-400 hover:bg-red-900/30' : 'text-red-500 hover:bg-red-50'
          } ${collapsed ? 'justify-center px-0' : ''}`}
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all ${
            settings.darkMode ? 'text-gray-500 hover:text-gray-300 hover:bg-gray-800' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
          } ${collapsed ? 'justify-center px-0' : ''}`}
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> <span>Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}
