import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Clock,
  TrendingUp,
  DollarSign,
  Calendar,
  UserCheck,
  ArrowUp,
  ArrowDown,
  Activity,
  Bell,
  MapPin,
  Filter,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts";
import Header from "../components/Header";
import { dashboardAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
  trendValue,
}) => (
  <div className="stat-card animate-fade-in">
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
          {title}
        </p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {subtitle}
          </p>
        )}
      </div>
      <div
        className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}
      >
        <Icon size={22} className="text-white" />
      </div>
    </div>
    {trendValue !== undefined && (
      <div
        className={`flex items-center gap-1 mt-3 text-xs font-medium ${trend >= 0 ? "text-green-600" : "text-red-500"}`}
      >
        {trend >= 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
        <span>{Math.abs(trendValue)}% vs last month</span>
      </div>
    )}
  </div>
);

const COLORS = [
  "#7c3aed",
  "#a855f7",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#0891b2",
  "#9333ea",
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-purple-100 dark:border-gray-700 p-3 text-xs">
        <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
          {label}
        </p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-medium">
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState("");
  const [filterRange, setFilterRange] = useState(7);
  const { user, hasPermission } = useAuth();

  const isAdmin = ["super_admin", "hr_admin", "hr_manager"].includes(
    user?.role,
  );
  const isDeptManager = user?.role === "dept_manager";
  const hasDashboardAccess = hasPermission("dashboard:read") && (isAdmin || isDeptManager);

  const fetchDashboard = () => {
    if (!hasDashboardAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);

    let promise;
    if (isDeptManager && user?.departmentId) {
      promise = dashboardAPI.getDepartmentDashboard(user.departmentId);
    } else if (isAdmin && filterDept) {
      promise = dashboardAPI.getDepartmentDashboard(filterDept);
    } else {
      promise = dashboardAPI.getFullDashboard();
    }

    promise
      .then((res) => {
        setStats(res.data);
        if (!filterDept && res.data.departmentData?.length > 0) {
          setDepartments(res.data.departmentData);
        }
      })
      .catch(() => setStats({}))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, [filterDept]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Loading dashboard...
          </p>
        </div>
      </div>
    );

  if (!hasDashboardAccess)
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Header
          title="Dashboard"
          subtitle={`Welcome, ${user?.name || "User"}`}
        />
        <div className="p-6 space-y-6">
          <div className="card text-center py-12">
            <Users
              size={48}
              className="mx-auto mb-4 text-purple-400 opacity-60"
            />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              Welcome to HR System
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Navigate to your available modules using the sidebar.
            </p>
          </div>
        </div>
      </div>
    );

  const s = stats || {};
  const deptData = s.departmentData || [];
  const attTrend = s.attendanceTrend || [];
  const perfDept = s.performanceByDept || [];
  const activeDeptName = filterDept
    ? departments.find((d) => d.id === filterDept)?.name ||
      "Selected department"
    : s.department?.name || "All departments";

  const overviewCards = [
    {
      title: "Total Employees",
      value: s.totalEmployees || 0,
      icon: Users,
      color: "gradient-purple",
      trend: 1,
      trendValue: 8,
    },
    {
      title: "Present Today",
      value: s.presentToday || 0,
      subtitle: `${s.absentToday || 0} absent`,
      icon: UserCheck,
      color: "gradient-green",
      trend: 1,
      trendValue: 5,
    },
    {
      title: "On Leave",
      value: s.onLeave || 0,
      subtitle: `${s.pendingLeaves || 0} requests pending`,
      icon: Calendar,
      color: "gradient-orange",
      trend: -1,
      trendValue: 2,
    },
    {
      title: "Late Today",
      value: s.lateToday || 0,
      icon: Clock,
      color: "bg-red-500",
      trend: -1,
      trendValue: 3,
    },
    {
      title: "Avg Performance",
      value: `${s.avgPerformance || 0}%`,
      icon: TrendingUp,
      color: "gradient-blue",
      trend: 1,
      trendValue: 4,
    },
    {
      title: "Monthly Payroll",
      value: `${(s.totalPayroll || 0).toLocaleString()} EGP`,
      icon: DollarSign,
      color: "gradient-purple",
      trend: 1,
      trendValue: 2,
    },
  ];

  const ratingColors = {
    Outstanding: "#7c3aed",
    "Exceeds Expectations": "#16a34a",
    "Meets Expectations": "#2563eb",
    "Needs Improvement": "#d97706",
    Unsatisfactory: "#dc2626",
  };

  const ratingData = Object.entries(s.ratingDist || {}).map(
    ([name, value]) => ({
      name,
      value,
      fill: ratingColors[name] || "#7c3aed",
    }),
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header
        title="Dashboard"
        subtitle={
          s.department
            ? `${s.department.name} Department Overview`
            : "Overview of your HR system"
        }
      />
      <div className="p-6 space-y-6">
        <div className="card">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
            <div>
              <h3 className="section-title mb-1">Dashboard Filters</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Live data updates by department and date range.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center w-full lg:w-auto">
              <div className="relative">
                <Filter
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                />
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="input-field pl-9 w-full sm:w-56"
                  disabled={!isAdmin}
                >
                  <option value="">
                    {isDeptManager
                      ? s.department?.name || "My Department"
                      : "All Departments"}
                  </option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={filterRange}
                onChange={(e) => setFilterRange(Number(e.target.value))}
                className="input-field w-full sm:w-40"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
              <button
                onClick={fetchDashboard}
                className="btn-secondary justify-center"
              >
                Refresh
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div className="rounded-2xl bg-purple-50 dark:bg-purple-900/20 p-4">
              <p className="text-xs text-purple-600 font-medium">
                Active Filter
              </p>
              <p className="font-semibold text-gray-900 dark:text-white mt-1">
                {activeDeptName}
              </p>
            </div>
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-900/20 p-4">
              <p className="text-xs text-blue-600 font-medium">Trend Window</p>
              <p className="font-semibold text-gray-900 dark:text-white mt-1">
                {filterRange} days
              </p>
            </div>
            {s.officeLat ||
              (s.officeLng && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 p-4">
                  <p className="text-xs text-amber-700 font-medium">
                    Geofence Office
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-white mt-1 flex items-center gap-2">
                    <MapPin size={14} className="text-amber-600" />
                    {Number(s.officeLat).toFixed(4)},{" "}
                    {Number(s.officeLng).toFixed(4)}
                  </p>
                </div>
              ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {overviewCards.map((card, i) => (
            <StatCard key={i} {...card} />
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="section-title mb-0">Attendance Trend</h3>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Last 7 days
                </p>
              </div>
              <span className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-600 px-3 py-1 rounded-full font-medium">
                Weekly
              </span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={attTrend}
                margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#6b7280" }} />
                <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="present"
                  name="Present"
                  stroke="#7c3aed"
                  fill="url(#colorPresent)"
                  strokeWidth={2}
                  dot={{ fill: "#7c3aed", r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="absent"
                  name="Absent"
                  stroke="#ef4444"
                  fill="url(#colorAbsent)"
                  strokeWidth={2}
                  dot={{ fill: "#ef4444", r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="late"
                  name="Late"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  fill="none"
                  dot={{ fill: "#f59e0b", r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="section-title mb-0">Department Distribution</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
              Department Distribution
            </p>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={deptData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {deptData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={entry.color || COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [value + " employees", name]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-2">
              {deptData.map((d, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: d.color || COLORS[i % COLORS.length],
                      }}
                    ></div>
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {d.name}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-300">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="section-title mb-0">
                  Performance by Department
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Performance by Department
                </p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={perfDept}
                margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="department"
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avgScore" name="Avg Score" radius={[6, 6, 0, 0]}>
                  {perfDept.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="section-title mb-0">Announcements</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
              Announcements
            </p>
            <div className="space-y-3">
              {(s.announcements || []).map((ann) => (
                <div
                  key={ann.id}
                  className={`p-3 rounded-xl border-l-4 ${ann.priority === "high" ? "bg-purple-50 dark:bg-purple-900/20 border-purple-500" : "bg-blue-50 dark:bg-blue-900/20 border-blue-400"}`}
                >
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ann.title}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    {ann.date}
                  </p>
                </div>
              ))}
              {(!s.announcements || s.announcements.length === 0) && (
                <div className="text-center py-8 text-gray-400 dark:text-gray-500">
                  <Bell size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No announcements</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="section-title mb-0">Recent Activity</h3>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Recent Activity
                </p>
              </div>
              <Link
                to="/employees"
                className="text-xs text-purple-600 font-medium hover:text-purple-700"
              >
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {(s.recentActivities || []).map((act, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-purple-50/50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-8 h-8 gradient-purple rounded-full flex items-center justify-center flex-shrink-0">
                    {act.icon === "calendar" ? (
                      <Calendar size={14} className="text-white" />
                    ) : (
                      <Clock size={14} className="text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {act.message}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                      {act.time}
                    </p>
                  </div>
                </div>
              ))}
              {(!s.recentActivities || s.recentActivities.length === 0) && (
                <div className="text-center py-8 text-gray-400 dark:text-gray-500">
                  <Activity size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="section-title mb-0">Performance Ratings</h3>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Performance Ratings
                </p>
              </div>
            </div>
            {ratingData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <RadialBarChart
                    cx="50%"
                    cy="50%"
                    innerRadius="20%"
                    outerRadius="90%"
                    data={ratingData}
                  >
                    <RadialBar dataKey="value" cornerRadius={6} />
                    <Tooltip formatter={(v, n) => [v + " employees", n]} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {ratingData.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: r.fill }}
                      ></div>
                      <span className="text-xs text-gray-600 dark:text-gray-400 truncate">
                        {r.name}
                      </span>
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-300 ml-auto">
                        {r.value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-gray-400 dark:text-gray-500">
                <TrendingUp size={32} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">No performance data yet</p>
                <Link
                  to="/performance"
                  className="text-purple-600 text-sm hover:underline"
                >
                  Add performance reviews
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
