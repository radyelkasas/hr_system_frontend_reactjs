import { useEffect, useState } from 'react';
import {
  Clock, MapPin, UserCheck, AlertCircle, CheckCircle,
  XCircle, Plus, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import Modal from '../components/Modal';
import { attendanceAPI, employeesAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

export default function Attendance() {
  const { hasPermission } = useAuth();
  const canWrite = hasPermission('attendance:create');
  const [todayData, setTodayData] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [attendanceList, setAttendanceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('today');
  const [showManual, setShowManual] = useState(false);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterEmp, setFilterEmp] = useState('');
  const [manualForm, setManualForm] = useState({ employeeId: '', date: format(new Date(), 'yyyy-MM-dd'), checkIn: '09:00', checkOut: '17:00', status: 'present', notes: '' });

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      attendanceAPI.getToday(),
      employeesAPI.getAll({ status: 'active' }),
      attendanceAPI.getAll({ month: filterMonth, year: filterYear, employeeId: filterEmp })
    ]).then(([today, emp, att]) => {
      setTodayData(today.data);
      setEmployees(emp.data || []);
      setAttendanceList(att.data || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, [filterMonth, filterYear, filterEmp]);

  const handleCheckOut = (empId) => {
    attendanceAPI.checkOut({ employeeId: empId })
      .then(() => { toast.success('Check-out successful'); fetchAll(); })
      .catch(err => toast.error(err.message));
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    attendanceAPI.manual(manualForm)
      .then(() => { toast.success('Attendance saved'); setShowManual(false); fetchAll(); })
      .catch(err => toast.error(err.message));
  };

  const stats = todayData?.stats || {};
  const today = format(new Date(), 'EEEE, MMMM d, yyyy');

  const todayRecordsByEmp = {};
  (todayData?.records || []).forEach(r => { todayRecordsByEmp[r.employeeId] = r; });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Attendance" subtitle="Smart attendance tracking" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Employees', value: stats.total || employees.length, icon: UserCheck, color: 'gradient-purple' },
            { label: 'Present Today', value: stats.present || 0, icon: CheckCircle, color: 'gradient-green' },
            { label: 'Absent Today', value: stats.absent || 0, icon: XCircle, color: 'bg-red-500' },
            { label: 'Late Today', value: stats.late || 0, icon: AlertCircle, color: 'gradient-orange' },
          ].map((item, i) => (
            <div key={i} className="stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{item.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <item.icon size={18} className="text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {['today', 'history'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-purple-700 text-white' : 'bg-white text-gray-600 hover:bg-purple-50 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:border-gray-700'}`}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
          {canWrite && (
            <button onClick={() => setShowManual(true)} className="btn-secondary ml-auto">
              <Plus size={15} /> Manual Entry
            </button>
          )}
          <button onClick={fetchAll} className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 hover:text-purple-600 hover:border-purple-200">
            <RefreshCw size={16} />
          </button>
        </div>

        {activeTab === 'today' && (
          <div className="card animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="section-title mb-0">Today's Attendance</h3>
                <p className="text-xs text-gray-400">{today}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                  <tr>
                    {['Employee', 'Department', 'Check In', 'Check Out', 'Status', 'Method', 'Actions'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {employees.map(emp => {
                    const record = todayRecordsByEmp[emp.id];
                    return (
                      <tr key={emp.id} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <div className="avatar text-xs" style={{ backgroundColor: emp.avatarColor || '#7c3aed' }}>{emp.avatar}</div>
                            <span className="font-medium text-gray-800 dark:text-gray-200">{emp.name}</span>
                          </div>
                        </td>
                        <td className="table-cell text-gray-500 dark:text-gray-400">{emp.department}</td>
                        <td className="table-cell">
                          {record?.checkIn ? (
                            <span className={`font-medium ${record.isLate ? 'text-amber-600' : 'text-green-600'}`}>
                              {record.checkIn} {record.isLate && <span className="text-xs">({record.lateMinutes}m late)</span>}
                            </span>
                          ) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="table-cell">{record?.checkOut ? <span className="text-red-500 font-medium">{record.checkOut}</span> : <span className="text-gray-300">—</span>}</td>
                        <td className="table-cell">
                          {record?.checkIn ? (
                            <span className={record.isLate ? 'badge-pending' : 'badge-active'}>{record.isLate ? 'Late' : 'Present'}</span>
                          ) : <span className="badge-inactive">Absent</span>}
                        </td>
                        <td className="table-cell">
                          {record?.method && (
                            <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                              {record.method === 'geofence' ? <MapPin size={11} className="text-blue-500" /> : <Clock size={11} />}
                              {record.method}
                            </span>
                          )}
                        </td>
                        <td className="table-cell">
                          {record?.checkIn && !record?.checkOut && (
                            <button onClick={() => handleCheckOut(emp.id)} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-lg hover:bg-red-100 font-medium">
                              Check Out
                            </button>
                          )}
                          {!record?.checkIn && (
                            <button
                              onClick={() => {
                                attendanceAPI.checkIn({ employeeId: emp.id, method: 'manual' })
                                  .then(() => { toast.success(`${emp.name} checked in`); fetchAll(); })
                                  .catch(err => toast.error(err.message));
                              }}
                              className="text-xs bg-green-50 text-green-600 px-2 py-1 rounded-lg hover:bg-green-100 font-medium"
                            >
                              Check In
                            </button>
                          )}
                          {record?.checkIn && record?.checkOut && (
                            <span className="text-xs text-gray-400">✓ Done</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="card animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title mb-0">Attendance History</h3>
              <div className="flex gap-2">
                <select value={filterEmp} onChange={e => setFilterEmp(e.target.value)} className="input-field w-48">
                  <option value="">All Employees</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
                <select value={filterMonth} onChange={e => setFilterMonth(Number(e.target.value))} className="input-field w-32">
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{new Date(2024, i).toLocaleString('default', { month: 'long' })}</option>
                  ))}
                </select>
                <select value={filterYear} onChange={e => setFilterYear(Number(e.target.value))} className="input-field w-24">
                  {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            {attendanceList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                    <tr>
                      {['Employee', 'Date', 'Check In', 'Check Out', 'Hours', 'Overtime', 'Status', 'Geofence'].map(h => (
                        <th key={h} className="table-header">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {attendanceList.map((a, i) => (
                      <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20">
                        <td className="table-cell font-medium">{a.employeeName}</td>
                        <td className="table-cell">{a.date}</td>
                        <td className="table-cell"><span className={a.isLate ? 'text-amber-600' : 'text-green-600'}>{a.checkIn || '—'}</span></td>
                        <td className="table-cell text-red-500">{a.checkOut || '—'}</td>
                        <td className="table-cell">{a.totalHours ? `${a.totalHours}h` : '—'}</td>
                        <td className="table-cell">{a.overtimeHours > 0 ? <span className="text-purple-600 font-medium">+{a.overtimeHours}h</span> : '—'}</td>
                        <td className="table-cell"><span className={a.isLate ? 'badge-pending' : a.checkIn ? 'badge-active' : 'badge-inactive'}>{a.isLate ? 'Late' : a.checkIn ? 'Present' : 'Absent'}</span></td>
                        <td className="table-cell">
                          {a.location ? (
                            <span className={`flex items-center gap-1 text-xs ${a.withinGeofence ? 'text-green-600' : 'text-red-500'}`}>
                              <MapPin size={11} /> {a.withinGeofence ? 'In Zone' : 'Out'}
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Clock size={40} className="mx-auto mb-2 opacity-40" />
                <p>No attendance records for this period</p>
              </div>
            )}
          </div>
        )}

      </div>

      <Modal isOpen={showManual} onClose={() => setShowManual(false)} title="Manual Attendance Entry">
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label className="form-label">Employee</label>
            <select required value={manualForm.employeeId} onChange={e => setManualForm({ ...manualForm, employeeId: e.target.value })} className="input-field">
              <option value="">Select Employee</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Date</label>
            <input type="date" required value={manualForm.date} onChange={e => setManualForm({ ...manualForm, date: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Check In</label>
              <input type="time" value={manualForm.checkIn} onChange={e => setManualForm({ ...manualForm, checkIn: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="form-label">Check Out</label>
              <input type="time" value={manualForm.checkOut} onChange={e => setManualForm({ ...manualForm, checkOut: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="form-label">Status</label>
            <select value={manualForm.status} onChange={e => setManualForm({ ...manualForm, status: e.target.value })} className="input-field">
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="half-day">Half Day</option>
            </select>
          </div>
          <div>
            <label className="form-label">Notes</label>
            <input value={manualForm.notes} onChange={e => setManualForm({ ...manualForm, notes: e.target.value })} className="input-field" placeholder="Optional notes..." />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowManual(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Save Attendance</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
