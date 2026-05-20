import React, { useEffect, useState } from 'react';
import {
  DollarSign, TrendingUp, Users, CheckCircle, AlertCircle,
  Plus, Download, Eye, Edit, Zap, RefreshCw, CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { payrollAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function Payroll() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('payroll:manage') || hasPermission('payroll:create');
  const [payrollList, setPayrollList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [totalNet, setTotalNet] = useState(0);
  const [showDetail, setShowDetail] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [showConfirmPayAll, setShowConfirmPayAll] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [activeTab, setActiveTab] = useState('list');

  const fetchPayroll = () => {
    setLoading(true);
    payrollAPI.getAll({ month: selectedMonth, year: selectedYear, status: filterStatus })
      .then(res => { setPayrollList(res.data || []); setTotalNet(res.totalNet || 0); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPayroll(); }, [selectedMonth, selectedYear, filterStatus]);

  const handleGenerate = async () => {
    try {
      await payrollAPI.generate({ month: selectedMonth, year: selectedYear });
      toast.success('Payroll generated successfully');
      setShowGenerate(false);
      fetchPayroll();
    } catch (err) { toast.error(err.message); }
  };

  const handlePayAll = async () => {
    try {
      await payrollAPI.payAll({ month: selectedMonth, year: selectedYear });
      toast.success('All payroll records marked as paid');
      fetchPayroll();
    } catch (err) { toast.error(err.message); }
  };

  const handleUpdatePayroll = async (e) => {
    e.preventDefault();
    try {
      const updated = {
        ...editForm,
        bonus: Number(editForm.bonus),
        netSalary: Number(editForm.baseSalary) + Number(editForm.allowances || 0) + Number(editForm.overtimePay || 0) + Number(editForm.bonus || 0)
          - Number(editForm.absenceDeduction || 0) - Number(editForm.lateDeduction || 0) - Number(editForm.taxDeduction || 0) - Number(editForm.socialInsurance || 0)
      };
      await payrollAPI.update(editForm.id, updated);
      toast.success('Payroll updated');
      setShowEditModal(false);
      fetchPayroll();
    } catch (err) { toast.error(err.message); }
  };

  const paid = payrollList.filter(p => p.status === 'paid');
  const pending = payrollList.filter(p => p.status === 'pending');
  const totalBase = payrollList.reduce((s, p) => s + (p.baseSalary || 0), 0);
  const totalDeductions = payrollList.reduce((s, p) => s + (p.absenceDeduction || 0) + (p.lateDeduction || 0) + (p.taxDeduction || 0) + (p.socialInsurance || 0), 0);
  const totalBonus = payrollList.reduce((s, p) => s + (p.bonus || 0), 0);

  const deptPayroll = {};
  payrollList.forEach(p => {
    if (!deptPayroll[p.department]) deptPayroll[p.department] = 0;
    deptPayroll[p.department] += p.netSalary || 0;
  });
  const deptChartData = Object.entries(deptPayroll).map(([dept, total]) => ({ dept: dept.length > 10 ? dept.substring(0, 10) + '..' : dept, total }));

  const pieData = [
    { name: 'Base Salary', value: totalBase, color: '#7c3aed' },
    { name: 'Deductions', value: totalDeductions, color: '#ef4444' },
    { name: 'Bonuses', value: totalBonus, color: '#16a34a' },
  ].filter(d => d.value > 0);

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Payroll" subtitle="Monthly salary management" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Net Payroll', value: `${totalNet.toLocaleString()} EGP`, icon: DollarSign, color: 'gradient-purple' },
            { label: 'Employees', value: payrollList.length, icon: Users, color: 'gradient-blue' },
            { label: 'Paid', value: paid.length, icon: CheckCircle, color: 'gradient-green' },
            { label: 'Pending', value: pending.length, icon: AlertCircle, color: 'gradient-orange' },
          ].map((item, i) => (
            <div key={i} className="stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{item.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <item.icon size={18} className="text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {['list', 'charts'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-purple-700 text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}>
                {tab}
              </button>
            ))}
            <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="input-field w-36">
              {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="input-field w-24">
              {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input-field w-28">
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          {canManage && (
            <div className="flex gap-2">
              {pending.length > 0 && (
                <button onClick={() => setShowConfirmPayAll(true)} className="btn-success">
                  <CreditCard size={15} /> Pay All ({pending.length})
                </button>
              )}
              <button onClick={() => setShowGenerate(true)} className="btn-primary">
                <Zap size={15} /> Generate Payroll
              </button>
            </div>
          )}
        </div>

        {activeTab === 'list' && (
          <div className="card animate-fade-in overflow-x-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin"></div>
              </div>
            ) : payrollList.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <DollarSign size={48} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium">No payroll records for {months[selectedMonth - 1]} {selectedYear}</p>
                {canManage && <button onClick={() => setShowGenerate(true)} className="btn-primary mt-4 mx-auto">Generate Payroll</button>}
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                  <tr>
                    {['Employee', 'Department', 'Base Salary', 'Deductions', 'Bonus', 'Net Salary', 'Attendance', 'Status', 'Actions'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {payrollList.map(p => (
                    <tr key={p.id} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                      <td className="table-cell font-medium">{p.employeeName}</td>
                      <td className="table-cell text-gray-500 dark:text-gray-400 text-xs">{p.department}</td>
                      <td className="table-cell">{p.baseSalary?.toLocaleString()} EGP</td>
                      <td className="table-cell text-red-500 font-medium">
                        -{((p.absenceDeduction || 0) + (p.lateDeduction || 0) + (p.taxDeduction || 0) + (p.socialInsurance || 0)).toLocaleString()} EGP
                      </td>
                      <td className="table-cell text-green-600">+{(p.bonus || 0).toLocaleString()} EGP</td>
                      <td className="table-cell">
                        <span className="font-bold text-purple-700 dark:text-purple-400 text-sm">{p.netSalary?.toLocaleString()} EGP</span>
                      </td>
                      <td className="table-cell">
                        <span className="text-xs">{p.presentDays}/{p.workingDays} days</span>
                        {p.lateDays > 0 && <span className="text-amber-500 text-xs block">{p.lateDays} late</span>}
                      </td>
                      <td className="table-cell">
                        <span className={p.status === 'paid' ? 'badge-paid' : 'badge-pending'}>{p.status}</span>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-1">
                          <button onClick={() => setShowDetail(p)} className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600"><Eye size={13} /></button>
                          {canManage && (
                            <>
                              <button onClick={() => { setEditForm({ ...p }); setShowEditModal(true); }} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"><Edit size={13} /></button>
                              {p.status === 'pending' && (
                                <button
                                  onClick={async () => {
                                    await payrollAPI.update(p.id, { ...p, status: 'paid', paymentDate: new Date().toISOString().split('T')[0] });
                                    toast.success('Marked as paid'); fetchPayroll();
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/30 text-green-600"
                                >
                                  <CheckCircle size={13} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-purple-50 dark:bg-purple-900/20">
                  <tr>
                    <td colSpan={2} className="table-cell font-bold text-gray-700 dark:text-gray-300">Total ({payrollList.length} employees)</td>
                    <td className="table-cell font-bold">{totalBase.toLocaleString()} EGP</td>
                    <td className="table-cell font-bold text-red-500">-{totalDeductions.toLocaleString()} EGP</td>
                    <td className="table-cell font-bold text-green-600">+{totalBonus.toLocaleString()} EGP</td>
                    <td className="table-cell font-bold text-purple-700 dark:text-purple-400 text-base">{totalNet.toLocaleString()} EGP</td>
                    <td colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        )}

        {activeTab === 'charts' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card">
              <h3 className="section-title">Payroll by Department</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="dept" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => [`${v.toLocaleString()} EGP`]} />
                  <Bar dataKey="total" name="Net Payroll" radius={[6, 6, 0, 0]}>
                    {deptChartData.map((_, i) => <Cell key={i} fill={['#7c3aed', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2'][i % 6]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card flex flex-col items-center">
              <h3 className="section-title w-full">Salary Breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={v => [`${v.toLocaleString()} EGP`]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex gap-4 flex-wrap justify-center">
                {pieData.map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                    <span className="text-xs text-gray-600 dark:text-gray-300">{item.name}: <strong>{item.value.toLocaleString()} EGP</strong></span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={!!showDetail} onClose={() => setShowDetail(null)} title="Payroll Detail">
        {showDetail && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
              <div className="w-12 h-12 gradient-purple rounded-xl flex items-center justify-center text-white font-bold text-lg">{showDetail.employeeName?.substring(0, 2).toUpperCase()}</div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white">{showDetail.employeeName}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{showDetail.department} · {showDetail.position}</p>
                <p className="text-sm text-purple-600 font-medium">{months[showDetail.month - 1]} {showDetail.year}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Base Salary', value: `${showDetail.baseSalary?.toLocaleString()} EGP`, color: 'text-gray-900 dark:text-white' },
                { label: 'Working Days', value: `${showDetail.presentDays}/${showDetail.workingDays}`, color: 'text-gray-900 dark:text-white' },
                { label: 'Allowances', value: `+${(showDetail.allowances || 0).toLocaleString()} EGP`, color: 'text-green-600' },
                { label: 'Overtime Pay', value: `+${(showDetail.overtimePay || 0).toLocaleString()} EGP`, color: 'text-green-600' },
                { label: 'Bonus', value: `+${(showDetail.bonus || 0).toLocaleString()} EGP`, color: 'text-green-600' },
                { label: 'Absence Deduction', value: `-${(showDetail.absenceDeduction || 0).toLocaleString()} EGP`, color: 'text-red-500' },
                { label: 'Late Deduction', value: `-${(showDetail.lateDeduction || 0).toLocaleString()} EGP`, color: 'text-red-500' },
                { label: 'Tax Deduction', value: `-${(showDetail.taxDeduction || 0).toLocaleString()} EGP`, color: 'text-red-500' },
                { label: 'Social Insurance', value: `-${(showDetail.socialInsurance || 0).toLocaleString()} EGP`, color: 'text-red-500' },
              ].map((item, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{item.label}</span>
                  <span className={`text-sm font-semibold ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center p-4 bg-purple-700 rounded-xl">
              <span className="text-white font-bold text-lg">Net Salary</span>
              <span className="text-white font-bold text-2xl">{showDetail.netSalary?.toLocaleString()} EGP</span>
            </div>
            <div className="flex justify-between items-center">
              <span className={`text-sm font-medium ${showDetail.status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                Status: {showDetail.status === 'paid' ? `✓ Paid on ${showDetail.paymentDate}` : '⏳ Pending'}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Payroll Record">
        {editForm && (
          <form onSubmit={handleUpdatePayroll} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Bonus (EGP)', key: 'bonus' },
                { label: 'Allowances', key: 'allowances' },
                { label: 'Absence Deduction', key: 'absenceDeduction' },
                { label: 'Late Deduction', key: 'lateDeduction' },
              ].map(item => (
                <div key={item.key}>
                  <label className="form-label">{item.label}</label>
                  <input type="number" value={editForm[item.key] || 0} onChange={e => setEditForm({ ...editForm, [item.key]: e.target.value })} className="input-field" />
                </div>
              ))}
            </div>
            <div>
              <label className="form-label">Status</label>
              <select value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })} className="input-field">
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Update</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Payroll">
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
            <p className="text-sm text-amber-700 font-medium">⚠️ This will generate payroll for all active employees for {months[selectedMonth - 1]} {selectedYear} based on attendance data.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Month</label>
              <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="input-field">
                {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Year</label>
              <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="input-field">
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowGenerate(false)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleGenerate} className="btn-primary flex-1 justify-center"><Zap size={15} /> Generate</button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showConfirmPayAll}
        onClose={() => setShowConfirmPayAll(false)}
        onConfirm={handlePayAll}
        title="Pay All Pending"
        message={`Mark all ${pending.length} pending payroll records as paid for ${months[selectedMonth - 1]} ${selectedYear}?`}
        confirmText="Confirm Pay All"
        danger={false}
      />
    </div>
  );
}
