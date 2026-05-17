import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Plus, Search, Filter, Edit, Trash2, Eye, Users,
  Phone, Mail, MapPin, Briefcase, Download, LayoutGrid, List
} from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { employeesAPI, departmentsAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

const INITIAL_FORM = {
  name: '', department: '', departmentId: '', position: '', salary: '',
  hireDate: '', phone: '', email: '', address: '', gender: 'male',
  nationalId: '', birthDate: '', emergencyContact: '', emergencyName: '',
  status: 'active', contractType: 'full-time', workLocation: 'office',
  education: '', skills: '', notes: ''
};

export default function Employees() {
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission } = useAuth();
  const canWrite = hasPermission('employees.create');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('search') || '');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showModal, setShowModal] = useState(false);
  const [editEmp, setEditEmp] = useState(null);
  const [deleteEmp, setDeleteEmp] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      employeesAPI.getAll({ search, department: filterDept, status: filterStatus }),
      departmentsAPI.getAll()
    ]).then(([empRes, deptRes]) => {
      setEmployees(empRes.data || []);
      setDepartments(deptRes.data || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    const urlSearch = new URLSearchParams(location.search).get('search') || '';
    setSearch(urlSearch);
  }, [location.search]);

  useEffect(() => { fetchData(); }, [search, filterDept, filterStatus]);

  const openAdd = () => { setEditEmp(null); setForm(INITIAL_FORM); setShowModal(true); };
  const openEdit = (emp) => {
    setEditEmp(emp);
    setForm({
      ...INITIAL_FORM, ...emp,
      skills: Array.isArray(emp.skills) ? emp.skills.join(', ') : emp.skills || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        salary: Number(form.salary),
        skills: form.skills ? form.skills.split(',').map(s => s.trim()).filter(Boolean) : []
      };
      if (editEmp) {
        await employeesAPI.update(editEmp.id, payload);
        toast.success('Employee updated successfully');
      } else {
        await employeesAPI.create(payload);
        toast.success('Employee added successfully');
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await employeesAPI.delete(deleteEmp.id);
      toast.success('Employee deleted');
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const statusBadge = (status) => {
    const map = { active: 'badge-active', 'on-leave': 'badge-leave', inactive: 'badge-inactive' };
    const labels = { active: 'Active', 'on-leave': 'On Leave', inactive: 'Inactive' };
    return <span className={map[status] || 'badge-inactive'}>{labels[status] || status}</span>;
  };

  const totalSalary = employees.reduce((s, e) => s + (Number(e.salary) || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Employees" subtitle="Manage your workforce" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: employees.length, color: 'text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20' },
            { label: 'Active', value: employees.filter(e => e.status === 'active').length, color: 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20' },
            { label: 'On Leave', value: employees.filter(e => e.status === 'on-leave').length, color: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
            { label: 'Total Payroll', value: `${totalSalary.toLocaleString()} EGP`, color: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
          ].map((item, i) => (
            <div key={i} className="card p-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
              <p className={`text-xl font-bold mt-1 ${item.color.split(' ')[0]}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex gap-3 flex-wrap w-full sm:w-auto">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search employees..."
                  className="input-field pl-9 w-52"
                />
              </div>
              <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="input-field w-44">
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input-field w-36">
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="on-leave">On Leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="flex gap-2 ml-auto">
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg border ${viewMode === 'grid' ? 'bg-purple-700 text-white border-purple-700' : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}><LayoutGrid size={16} /></button>
              <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg border ${viewMode === 'list' ? 'bg-purple-700 text-white border-purple-700' : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}><List size={16} /></button>
              {canWrite && (
                <button onClick={() => navigate('/employees/add')} className="btn-primary">
                  <Plus size={16} /> Add Employee
                </button>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
          </div>
        ) : employees.length === 0 ? (
          <div className="card text-center py-16">
            <Users size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No employees found</p>
            {canWrite && <button onClick={openAdd} className="btn-primary mt-4 mx-auto">Add First Employee</button>}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {employees.map(emp => (
              <div key={emp.id} className="card hover:shadow-card-hover transition-all duration-300 group animate-fade-in">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="avatar-lg" style={{ backgroundColor: emp.avatarColor || '#7c3aed' }}>
                      {emp.avatar || emp.name?.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">{emp.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{emp.employeeCode}</p>
                    </div>
                  </div>
                  {statusBadge(emp.status)}
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Briefcase size={12} className="text-purple-400" />
                    <span className="truncate">{emp.position}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Users size={12} className="text-purple-400" />
                    <span>{emp.department}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Mail size={12} className="text-purple-400" />
                    <span className="truncate">{emp.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Phone size={12} className="text-purple-400" />
                    <span>{emp.phone}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                  <span className="text-sm font-bold text-purple-700 dark:text-purple-400">{Number(emp.salary).toLocaleString()} <span className="text-xs font-normal text-gray-400 dark:text-gray-400">EGP</span></span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link to={`/employees/${emp.id}`} className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600">
                      <Eye size={15} />
                    </Link>
                    {canWrite && (
                      <>
                        <button onClick={() => openEdit(emp)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600">
                          <Edit size={15} />
                        </button>
                        <button onClick={() => setDeleteEmp(emp)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500">
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full">
              <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                <tr>
                  {['Employee', 'Department', 'Position', 'Salary', 'Hire Date', 'Status', 'Actions'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {employees.map(emp => (
                  <tr key={emp.id} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="avatar" style={{ backgroundColor: emp.avatarColor || '#7c3aed' }}>
                          {emp.avatar || emp.name?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-gray-200">{emp.name}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-400">{emp.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">{emp.department}</td>
                    <td className="table-cell">{emp.position}</td>
                    <td className="table-cell font-semibold text-purple-700 dark:text-purple-400">{Number(emp.salary).toLocaleString()} EGP</td>
                    <td className="table-cell">{emp.hireDate}</td>
                    <td className="table-cell">{statusBadge(emp.status)}</td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Link to={`/employees/${emp.id}`} className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600"><Eye size={14} /></Link>
                        {canWrite && (
                          <>
                            <button onClick={() => openEdit(emp)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"><Edit size={14} /></button>
                            <button onClick={() => setDeleteEmp(emp)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"><Trash2 size={14} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editEmp ? `Edit: ${editEmp.name}` : 'Add New Employee'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">Personal Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Full Name *</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Ahmed Mohamed Ali" />
              </div>
              <div>
                <label className="form-label">Gender</label>
                <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="input-field">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="form-label">National ID</label>
                <input value={form.nationalId} onChange={e => setForm({ ...form, nationalId: e.target.value })} className="input-field" placeholder="29001154321001" />
              </div>
              <div>
                <label className="form-label">Birth Date</label>
                <input type="date" value={form.birthDate} onChange={e => setForm({ ...form, birthDate: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="form-label">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="+20-100-000-0000" />
              </div>
              <div>
                <label className="form-label">Email *</label>
                <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="email@company.com" />
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Address</label>
                <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="input-field" placeholder="Cairo, Egypt" />
              </div>
              <div>
                <label className="form-label">Emergency Contact Name</label>
                <input value={form.emergencyName} onChange={e => setForm({ ...form, emergencyName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="form-label">Emergency Contact Phone</label>
                <input value={form.emergencyContact} onChange={e => setForm({ ...form, emergencyContact: e.target.value })} className="input-field" />
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">Job Information</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Department *</label>
                <select
                  required
                  value={form.departmentId}
                  onChange={e => {
                    const dept = departments.find(d => d.id === e.target.value);
                    setForm({ ...form, departmentId: e.target.value, department: dept?.name || '' });
                  }}
                  className="input-field"
                >
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Position *</label>
                <input required value={form.position} onChange={e => setForm({ ...form, position: e.target.value })} className="input-field" placeholder="Senior Developer" />
              </div>
              <div>
                <label className="form-label">Salary (EGP) *</label>
                <input required type="number" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} className="input-field" placeholder="15000" />
              </div>
              <div>
                <label className="form-label">Hire Date *</label>
                <input required type="date" value={form.hireDate} onChange={e => setForm({ ...form, hireDate: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="form-label">Contract Type</label>
                <select value={form.contractType} onChange={e => setForm({ ...form, contractType: e.target.value })} className="input-field">
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="intern">Intern</option>
                </select>
              </div>
              <div>
                <label className="form-label">Work Location</label>
                <select value={form.workLocation} onChange={e => setForm({ ...form, workLocation: e.target.value })} className="input-field">
                  <option value="office">Office</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="input-field">
                  <option value="active">Active</option>
                  <option value="on-leave">On Leave</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="form-label">Education</label>
                <input value={form.education} onChange={e => setForm({ ...form, education: e.target.value })} className="input-field" placeholder="B.Sc. Computer Science" />
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Skills (comma-separated)</label>
                <input value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} className="input-field" placeholder="React, Node.js, Python" />
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Notes</label>
                <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input-field" rows={2} placeholder="Additional notes..." />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? 'Saving...' : editEmp ? 'Update Employee' : 'Add Employee'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteEmp}
        onClose={() => setDeleteEmp(null)}
        onConfirm={handleDelete}
        title="Delete Employee"
        message={`Are you sure you want to delete ${deleteEmp?.name}? This action cannot be undone.`}
        confirmText="Delete Employee"
      />
    </div>
  );
}
