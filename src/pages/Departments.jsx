import React, { useEffect, useState } from 'react';
import { Building2, Users, Plus, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { departmentsAPI, employeesAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#7c3aed', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2', '#9333ea', '#059669'];

export default function Departments() {
  const { hasPermission } = useAuth();
  const canWrite = hasPermission('departments.create');
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editDept, setEditDept] = useState(null);
  const [deleteDept, setDeleteDept] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ name: '', managerId: '', color: '#7c3aed' });

  const fetchAll = () => {
    setLoading(true);
    Promise.all([departmentsAPI.getAll(), employeesAPI.getAll()])
      .then(([d, e]) => { setDepartments(d.data || []); setEmployees(e.data || []); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const openAdd = () => { setEditDept(null); setForm({ name: '', managerId: '', color: '#7c3aed' }); setShowModal(true); };
  const openEdit = (d) => { setEditDept(d); setForm({ name: d.name, managerId: d.managerId || '', color: d.color || '#7c3aed' }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editDept) { await departmentsAPI.update(editDept.id, form); toast.success('Department updated'); }
      else { await departmentsAPI.create(form); toast.success('Department created'); }
      setShowModal(false); fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    try { await departmentsAPI.delete(deleteDept.id); toast.success('Department deleted'); fetchAll(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Departments" subtitle="Manage departments" />
      <div className="p-6 space-y-5">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{departments.length} departments · {employees.length} total employees</p>
          </div>
          {canWrite && <button onClick={openAdd} className="btn-primary"><Plus size={15} /> Add Department</button>}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin"></div></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {departments.map(dept => (
              <div key={dept.id} className="card hover:shadow-card-hover transition-all group animate-fade-in">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${dept.color}20` }}>
                      <Building2 size={20} style={{ color: dept.color }} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">{dept.name}</h3>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(dept)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"><Edit size={14} /></button>
                      <button onClick={() => setDeleteDept(dept)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"><Trash2 size={14} /></button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                      <Users size={14} />
                      <span className="text-sm">Employees</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white">{dept.employeeCount}</span>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <p className="text-xs text-gray-400 dark:text-gray-500">Manager</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{dept.manager || 'Not assigned'}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: dept.color }}></div>
                    <span className="text-xs text-gray-400 dark:text-gray-500">Dept. ID: {dept.id}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 ml-auto">
                      <div className="h-full rounded-full" style={{ width: `${(dept.employeeCount / Math.max(...departments.map(d => d.employeeCount), 1)) * 100}%`, backgroundColor: dept.color }}></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editDept ? 'Edit Department' : 'Add Department'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Department Name *</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Engineering" />
          </div>
          <div>
            <label className="form-label">Manager</label>
            <select value={form.managerId} onChange={e => setForm({ ...form, managerId: e.target.value })} className="input-field">
              <option value="">No manager assigned</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Department Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="w-12 h-10 rounded-lg cursor-pointer border border-gray-200 dark:border-gray-700" />
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                    className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${form.color === c ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">{editDept ? 'Update' : 'Create'} Department</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteDept}
        onClose={() => setDeleteDept(null)}
        onConfirm={handleDelete}
        title="Delete Department"
        message={`Delete ${deleteDept?.name} department? Employees must be reassigned first.`}
      />
    </div>
  );
}
