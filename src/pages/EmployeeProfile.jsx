import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Mail, Phone, MapPin, Briefcase, Calendar, Users,
  GraduationCap, Shield, TrendingUp, Clock, DollarSign, Star,
  Edit, Trash2, Activity, Award
} from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Header from '../components/Header';
import { employeesAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function EmployeeProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('employee:update');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    employeesAPI.getById(id)
      .then(res => { setData(res.data); setLoading(false); })
      .catch(() => { toast.error('Employee not found'); navigate('/employees'); });
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-10 h-10 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
    </div>
  );

  if (!data) return null;

  const emp = data;
  const perf = emp.performance || [];
  const payroll = emp.payroll || [];
  const leaves = emp.leaves || [];
  const attendance = emp.attendance || [];
  const leaveBalance = emp.leaveBalance || {};

  const statusBadge = (status) => {
    const map = { active: 'badge-active', 'on-leave': 'badge-leave', inactive: 'badge-inactive' };
    const labels = { active: 'Active', 'on-leave': 'On Leave', inactive: 'Inactive' };
    return <span className={map[status] || 'badge-inactive'}>{labels[status] || status}</span>;
  };

  const latestPerf = perf.length > 0 ? perf[perf.length - 1] : null;
  const perfTrend = perf.map(p => ({ period: p.period, score: p.overallScore }));

  const radarData = latestPerf ? [
    { subject: 'OKR Progress', A: latestPerf.objectives?.reduce((s, o) => s + o.progress, 0) / (latestPerf.objectives?.length || 1) || 0 },
    { subject: 'KPI Score', A: latestPerf.kpis?.reduce((s, k) => s + Math.min(100, (k.actual / k.target) * 100), 0) / (latestPerf.kpis?.length || 1) || 0 },
    { subject: 'Attendance', A: attendance.length > 0 ? (attendance.filter(a => a.checkIn).length / attendance.length) * 100 : 85 },
    { subject: 'Punctuality', A: attendance.length > 0 ? ((attendance.filter(a => !a.isLate).length / attendance.length) * 100) : 80 },
    { subject: 'Overall', A: latestPerf.overallScore || 0 },
  ] : [];

  const tabs = ['overview', 'performance', 'attendance', 'payroll', 'leaves'];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Employee Profile" subtitle="Employee Details" />
      <div className="p-6 space-y-5">

        <Link to="/employees" className="inline-flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 font-medium">
          <ArrowLeft size={16} /> Back to Employees
        </Link>

        <div className="card">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0" style={{ backgroundColor: emp.avatarColor || '#7c3aed' }}>
              {emp.avatar}
            </div>
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{emp.name}</h2>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-purple-600 font-medium text-sm">{emp.employeeCode}</span>
                    <span className="text-gray-300">·</span>
                    {statusBadge(emp.status)}
                  </div>
                </div>
                {canEdit && (
                  <div className="flex gap-2">
                    <Link to={`/employees`} state={{ edit: emp.id }} className="btn-secondary text-xs px-3 py-1.5">
                      <Edit size={14} /> Edit
                    </Link>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Briefcase size={15} className="text-purple-400" />
                  <div><p className="font-medium">{emp.position}</p><p className="text-xs text-gray-400">Position</p></div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Users size={15} className="text-purple-400" />
                  <div><p className="font-medium">{emp.department}</p><p className="text-xs text-gray-400">Department</p></div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <DollarSign size={15} className="text-purple-400" />
                  <div><p className="font-medium">{Number(emp.salary).toLocaleString()} EGP</p><p className="text-xs text-gray-400">Monthly Salary</p></div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Calendar size={15} className="text-purple-400" />
                  <div><p className="font-medium">{emp.hireDate}</p><p className="text-xs text-gray-400">Hire Date</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize whitespace-nowrap transition-all ${
                activeTab === tab ? 'bg-purple-700 text-white shadow-sm' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 border border-gray-200 dark:border-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 animate-fade-in">
            <div className="xl:col-span-2 space-y-5">
              <div className="card">
                <h3 className="section-title">Contact Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { icon: Mail, label: 'Email', value: emp.email },
                    { icon: Phone, label: 'Phone', value: emp.phone },
                    { icon: MapPin, label: 'Address', value: emp.address },
                    { icon: Shield, label: 'National ID', value: emp.nationalId },
                    { icon: Calendar, label: 'Birth Date', value: emp.birthDate },
                    { icon: Users, label: 'Emergency Contact', value: `${emp.emergencyName} - ${emp.emergencyContact}` },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                      <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                        <item.icon size={15} className="text-purple-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">{item.label}</p>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{item.value || 'N/A'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="section-title">Job Details</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Contract', value: emp.contractType },
                    { label: 'Work Location', value: emp.workLocation },
                    { label: 'Education', value: emp.education },
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20">
                      <p className="text-xs text-gray-400 capitalize">{item.label}</p>
                      <p className="text-sm font-semibold text-purple-700 mt-0.5 capitalize">{item.value || 'N/A'}</p>
                    </div>
                  ))}
                </div>
                {emp.skills && emp.skills.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs text-gray-400 mb-2">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(emp.skills) ? emp.skills : emp.skills.split(',')).map((skill, i) => (
                        <span key={i} className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-medium">{skill.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}
                {emp.notes && <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-xl border-l-4 border-amber-400">{emp.notes}</p>}
              </div>
            </div>

            <div className="space-y-5">
              <div className="card">
                <h3 className="section-title">Leave Balance</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Annual Leave', total: leaveBalance.annual || 21, used: leaveBalance.used || 0, color: '#7c3aed' },
                    { label: 'Sick Leave', total: leaveBalance.sick || 10, used: leaveBalance.sickUsed || 0, color: '#2563eb' },
                    { label: 'Emergency Leave', total: leaveBalance.emergency || 5, used: leaveBalance.emergencyUsed || 0, color: '#d97706' },
                  ].map((item, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600 dark:text-gray-300 font-medium">{item.label}</span>
                        <span className="text-gray-500 dark:text-gray-400">{item.used}/{item.total} days used</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${(item.used / item.total) * 100}%`, backgroundColor: item.color }}></div>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{item.total - item.used} days remaining</p>
                    </div>
                  ))}
                </div>
              </div>

              {latestPerf && (
                <div className="card">
                  <h3 className="section-title">Latest Performance</h3>
                  <div className="text-center mb-3">
                    <div className="text-4xl font-bold text-purple-700">{latestPerf.overallScore}%</div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{latestPerf.rating}</p>
                    <p className="text-xs text-gray-400">{latestPerf.period}</p>
                  </div>
                  {radarData.length > 0 && (
                    <ResponsiveContainer width="100%" height={160}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="#e9d5ff" />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: '#6b7280' }} />
                        <Radar dataKey="A" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.25} strokeWidth={2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="space-y-5 animate-fade-in">
            {perfTrend.length > 1 && (
              <div className="card">
                <h3 className="section-title">Performance Trend</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={perfTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={3} dot={{ fill: '#7c3aed', r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            {perf.map(p => (
              <div key={p.id} className="card">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white">{p.period} Performance Review</h3>
                    <p className="text-xs text-gray-400">Type: {p.type}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-purple-700">{p.overallScore}%</div>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{p.rating}</span>
                  </div>
                </div>
                <div className="space-y-3 mb-4">
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Objectives (OKRs)</p>
                  {(p.objectives || []).map(obj => (
                    <div key={obj.id} className="bg-purple-50/50 dark:bg-purple-900/20 rounded-xl p-3">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{obj.title}</span>
                        <span className="text-sm font-bold text-purple-700">{obj.progress}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${obj.progress}%`, background: 'linear-gradient(90deg, #7c3aed, #a855f7)' }}></div>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Weight: {obj.weight}%</p>
                    </div>
                  ))}
                </div>
                {(p.kpis || []).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">KPIs</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {p.kpis.map(kpi => (
                        <div key={kpi.id} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                          <p className="text-xs text-gray-500 dark:text-gray-400">{kpi.name}</p>
                          <div className="flex items-end gap-1 mt-1">
                            <span className="text-lg font-bold text-gray-900 dark:text-white">{kpi.actual}</span>
                            <span className="text-xs text-gray-400 mb-0.5">/ {kpi.target} {kpi.unit}</span>
                          </div>
                          <div className="progress-bar mt-1">
                            <div className="progress-fill" style={{ width: `${Math.min(100, (kpi.actual / kpi.target) * 100)}%`, backgroundColor: kpi.actual >= kpi.target ? '#16a34a' : '#7c3aed' }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {p.comments && <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 italic bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl">"{p.comments}"</p>}
              </div>
            ))}
            {perf.length === 0 && (
              <div className="card text-center py-12 text-gray-400">
                <Award size={40} className="mx-auto mb-2 opacity-40" />
                <p>No performance records yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="card animate-fade-in">
            <h3 className="section-title">Attendance History</h3>
            {attendance.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                    <tr>
                      {['Date', 'Check In', 'Check Out', 'Hours', 'Status', 'Late'].map(h => (
                        <th key={h} className="table-header">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {attendance.map((a, i) => (
                      <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/30">
                        <td className="table-cell font-medium">{a.date}</td>
                        <td className="table-cell text-green-600 font-medium">{a.checkIn || '-'}</td>
                        <td className="table-cell text-red-500 font-medium">{a.checkOut || '-'}</td>
                        <td className="table-cell">{a.totalHours ? `${a.totalHours}h` : '-'}</td>
                        <td className="table-cell"><span className={a.status === 'present' ? 'badge-active' : 'badge-inactive'}>{a.status}</span></td>
                        <td className="table-cell">{a.isLate ? <span className="text-amber-600 text-xs font-medium">{a.lateMinutes}min late</span> : <span className="text-green-600 text-xs">On time</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Clock size={40} className="mx-auto mb-2 opacity-40" />
                <p>No attendance records</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'payroll' && (
          <div className="card animate-fade-in">
            <h3 className="section-title">Payroll History</h3>
            {payroll.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                    <tr>
                      {['Period', 'Base Salary', 'Deductions', 'Bonus', 'Net Salary', 'Status'].map(h => (
                        <th key={h} className="table-header">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {payroll.map((p, i) => (
                      <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/30">
                        <td className="table-cell font-medium">{p.period}</td>
                        <td className="table-cell">{p.baseSalary?.toLocaleString()} EGP</td>
                        <td className="table-cell text-red-500">-{((p.absenceDeduction || 0) + (p.lateDeduction || 0) + (p.taxDeduction || 0) + (p.socialInsurance || 0)).toLocaleString()} EGP</td>
                        <td className="table-cell text-green-600">+{(p.bonus || 0).toLocaleString()} EGP</td>
                        <td className="table-cell font-bold text-purple-700">{p.netSalary?.toLocaleString()} EGP</td>
                        <td className="table-cell"><span className={p.status === 'paid' ? 'badge-paid' : 'badge-pending'}>{p.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <DollarSign size={40} className="mx-auto mb-2 opacity-40" />
                <p>No payroll records</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaves' && (
          <div className="card animate-fade-in">
            <h3 className="section-title">Leave History</h3>
            {leaves.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                    <tr>
                      {['Type', 'Start Date', 'End Date', 'Days', 'Reason', 'Status'].map(h => (
                        <th key={h} className="table-header">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {leaves.map((l, i) => (
                      <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/30">
                        <td className="table-cell"><span className="capitalize font-medium">{l.type}</span></td>
                        <td className="table-cell">{l.startDate}</td>
                        <td className="table-cell">{l.endDate}</td>
                        <td className="table-cell font-bold">{l.days}</td>
                        <td className="table-cell text-gray-500 dark:text-gray-400">{l.reason}</td>
                        <td className="table-cell"><span className={`badge-${l.status}`}>{l.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Calendar size={40} className="mx-auto mb-2 opacity-40" />
                <p>No leave records</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
