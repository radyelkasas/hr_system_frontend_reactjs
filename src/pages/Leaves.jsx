import React, { useEffect, useState } from 'react';
import {
  Calendar, Plus, Check, X, Clock, AlertCircle, Trash2, Filter, Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { leavesAPI, employeesAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

const LEAVE_TYPES = [
  { value: 'annual', label: 'Annual Leave', color: '#7c3aed' },
  { value: 'sick', label: 'Sick Leave', color: '#2563eb' },
  { value: 'emergency', label: 'Emergency Leave', color: '#dc2626' },
  { value: 'maternity', label: 'Maternity/Paternity', color: '#d97706' },
  { value: 'unpaid', label: 'Unpaid Leave', color: '#6b7280' },
];

export default function Leaves() {
  const { hasPermission } = useAuth();
  const canApprove = hasPermission('leaves.approve');
  const canCreate = hasPermission('leaves.create') || hasPermission('leaves.self');
  const canDelete = hasPermission('leaves.delete');
  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('requests');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteLeave, setDeleteLeave] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [showReject, setShowReject] = useState(null);
  const [form, setForm] = useState({
    employeeId: '', type: 'annual', startDate: '', endDate: '', reason: ''
  });

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      leavesAPI.getAll({ status: filterStatus, type: filterType }),
      leavesAPI.getBalances(),
      employeesAPI.getAll({ status: 'active' })
    ]).then(([l, b, e]) => {
      setLeaves(l.data || []);
      setBalances(b.data || []);
      setEmployees(e.data || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, [filterStatus, filterType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await leavesAPI.create(form);
      toast.success('Leave request submitted');
      setShowAdd(false);
      fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleApprove = async (id) => {
    try {
      await leavesAPI.approve(id, { notes: 'Approved' });
      toast.success('Leave approved');
      fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleReject = async () => {
    try {
      await leavesAPI.reject(showReject, { notes: rejectNote || 'Rejected' });
      toast.success('Leave rejected');
      setShowReject(null);
      setRejectNote('');
      fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    try {
      await leavesAPI.delete(deleteLeave.id);
      toast.success('Leave request deleted');
      fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const statusBadge = (status) => {
    const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' };
    return <span className={map[status] || 'badge-inactive'}>{status}</span>;
  };

  const getTypeColor = (type) => LEAVE_TYPES.find(t => t.value === type)?.color || '#7c3aed';

  const pending = leaves.filter(l => l.status === 'pending');
  const approved = leaves.filter(l => l.status === 'approved');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Leaves" subtitle="Leave management" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Requests', value: leaves.length, icon: Calendar, color: 'gradient-purple' },
            { label: 'Pending', value: pending.length, icon: Clock, color: 'gradient-orange' },
            { label: 'Approved', value: approved.length, icon: Check, color: 'gradient-green' },
            { label: 'Rejected', value: leaves.filter(l => l.status === 'rejected').length, icon: X, color: 'bg-red-500' },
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

        <div className="flex gap-2 flex-wrap items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {['requests', 'balances'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-purple-700 text-white' : 'bg-white text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:border-gray-700'}`}>
                {tab === 'balances' ? 'Leave Balances' : 'Leave Requests'}
              </button>
            ))}
            {activeTab === 'requests' && (
              <>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input-field w-32">
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <select value={filterType} onChange={e => setFilterType(e.target.value)} className="input-field w-36">
                  <option value="">All Types</option>
                  {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </>
            )}
          </div>
          {canCreate && (
            <button onClick={() => setShowAdd(true)} className="btn-primary">
              <Plus size={15} /> New Request
            </button>
          )}
        </div>

        {activeTab === 'requests' && (
          <div className="space-y-3 animate-fade-in">
            {loading ? (
              <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin"></div></div>
            ) : leaves.length === 0 ? (
              <div className="card text-center py-16 text-gray-400">
                <Calendar size={48} className="mx-auto mb-3 opacity-30" />
                <p>No leave requests found</p>
              </div>
            ) : (
              <>
                {pending.length > 0 && (
                  <div>
                    <p className="text-sm font-bold text-amber-600 mb-2 flex items-center gap-2"><AlertCircle size={15} /> Pending Approval ({pending.length})</p>
                    <div className="space-y-2">
                      {pending.map(leave => (
                        <div key={leave.id} className="card border-l-4 border-amber-400 animate-fade-in hover:shadow-card-hover transition-all">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                              <div className="avatar text-xs mt-0.5" style={{ backgroundColor: leave.avatarColor || '#7c3aed' }}>{leave.avatar || leave.employeeName?.substring(0, 2).toUpperCase()}</div>
                              <div>
                                <p className="font-bold text-gray-900 dark:text-white">{leave.employeeName}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{leave.department}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ backgroundColor: getTypeColor(leave.type) }}>{leave.type}</span>
                                  <span className="text-xs text-gray-500 dark:text-gray-400">{leave.startDate} → {leave.endDate}</span>
                                  <span className="text-xs font-bold text-purple-700 dark:text-purple-400">{leave.days} days</span>
                                </div>
                                {leave.reason && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">"{leave.reason}"</p>}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {canApprove && (
                                <>
                                  <button onClick={() => handleApprove(leave.id)} className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-medium hover:bg-green-200 dark:hover:bg-green-900/30">
                                    <Check size={13} /> Approve
                                  </button>
                                  <button onClick={() => setShowReject(leave.id)} className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-medium hover:bg-red-200 dark:hover:bg-red-900/30">
                                    <X size={13} /> Reject
                                  </button>
                                </>
                              )}
                              {canDelete && <button onClick={() => setDeleteLeave(leave)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"><Trash2 size={13} /></button>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  {approved.length > 0 && <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">All Requests</p>}
                  <div className="card overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                        <tr>
                          {['Employee', 'Type', 'Start', 'End', 'Days', 'Reason', 'Applied', 'Status', 'Actions'].map(h => (
                            <th key={h} className="table-header">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                        {leaves.filter(l => l.status !== 'pending').map(leave => (
                          <tr key={leave.id} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                            <td className="table-cell">
                              <div className="flex items-center gap-2">
                                <div className="avatar text-xs" style={{ backgroundColor: leave.avatarColor || '#7c3aed' }}>{leave.avatar || leave.employeeName?.substring(0, 2).toUpperCase()}</div>
                                <div>
                                  <p className="font-medium">{leave.employeeName}</p>
                                  <p className="text-xs text-gray-400">{leave.department}</p>
                                </div>
                              </div>
                            </td>
                            <td className="table-cell">
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ backgroundColor: getTypeColor(leave.type) }}>{leave.type}</span>
                            </td>
                            <td className="table-cell">{leave.startDate}</td>
                            <td className="table-cell">{leave.endDate}</td>
                            <td className="table-cell font-bold text-purple-700 dark:text-purple-400">{leave.days}</td>
                            <td className="table-cell text-gray-500 dark:text-gray-400 max-w-32 truncate">{leave.reason || '—'}</td>
                            <td className="table-cell text-xs text-gray-400">{leave.appliedDate}</td>
                            <td className="table-cell">{statusBadge(leave.status)}</td>
                            <td className="table-cell">
                              {canDelete && <button onClick={() => setDeleteLeave(leave)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400"><Trash2 size={13} /></button>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'balances' && (
          <div className="card animate-fade-in overflow-x-auto">
            <h3 className="section-title">Leave Balances</h3>
            <table className="w-full">
              <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                <tr>
                  {['Employee', 'Department', 'Annual (Used/Total)', 'Sick (Used/Total)', 'Emergency (Used/Total)', 'Remaining Annual'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {balances.map((b, i) => (
                  <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                    <td className="table-cell font-medium">{b.employeeName}</td>
                    <td className="table-cell text-gray-500 dark:text-gray-400">{b.department}</td>
                    <td className="table-cell">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>{b.used}/{b.annual}</span>
                        </div>
                        <div className="progress-bar w-24">
                          <div className="progress-fill" style={{ width: `${(b.used / b.annual) * 100}%`, backgroundColor: '#7c3aed' }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div>
                        <span className="text-xs">{b.sickUsed}/{b.sick}</span>
                        <div className="progress-bar w-24 mt-1">
                          <div className="progress-fill" style={{ width: `${(b.sickUsed / b.sick) * 100}%`, backgroundColor: '#2563eb' }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div>
                        <span className="text-xs">{b.emergencyUsed}/{b.emergency}</span>
                        <div className="progress-bar w-24 mt-1">
                          <div className="progress-fill" style={{ width: `${(b.emergencyUsed / b.emergency) * 100}%`, backgroundColor: '#dc2626' }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`font-bold text-sm ${b.remaining < 5 ? 'text-red-500' : 'text-green-600'}`}>{b.remaining} days</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="New Leave Request">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Employee *</label>
            <select required value={form.employeeId} onChange={e => setForm({ ...form, employeeId: e.target.value })} className="input-field">
              <option value="">Select Employee</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Leave Type *</label>
            <select required value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="input-field">
              {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Start Date *</label>
              <input required type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="form-label">End Date *</label>
              <input required type="date" value={form.endDate} min={form.startDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className="input-field" />
            </div>
          </div>
          {form.startDate && form.endDate && (
            <div className="bg-purple-50 dark:bg-gray-800 p-3 rounded-xl text-sm text-purple-700 dark:text-purple-400 font-medium">
              Duration: {Math.ceil((new Date(form.endDate) - new Date(form.startDate)) / 86400000) + 1} days
            </div>
          )}
          <div>
            <label className="form-label">Reason</label>
            <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="input-field" rows={3} placeholder="Reason for leave..." />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Submit Request</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!showReject} onClose={() => setShowReject(null)} title="Reject Leave Request" size="sm">
        <div className="space-y-4">
          <div>
            <label className="form-label">Rejection Reason</label>
            <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)} className="input-field" rows={3} placeholder="Reason for rejection..." />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowReject(null)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleReject} className="btn-danger flex-1 justify-center"><X size={15} /> Reject</button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteLeave}
        onClose={() => setDeleteLeave(null)}
        onConfirm={handleDelete}
        title="Delete Leave Request"
        message={`Delete this leave request for ${deleteLeave?.employeeName}?`}
      />
    </div>
  );
}
