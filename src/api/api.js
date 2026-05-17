// ─── Mock API Layer ─────────────────────────────────────────────────────────────
// Replaces real API calls with localStorage-backed fake data.
// Ready for backend integration: just swap this file with the real API module.

import {
  DEPARTMENTS, EMPLOYEES, ATTENDANCE_TODAY, ATTENDANCE_HISTORY,
  PERFORMANCE, PAYROLL, LEAVES, LEAVE_BALANCES, DASHBOARD_STATS,
  SETTINGS, FORMS, FORM_RESPONSES, USERS,
} from '../data/fakeData';

// ─── LocalStorage helpers ───────────────────────────────────────────────────────
const LS = {
  get(key, fallback) {
    try { const v = localStorage.getItem(`hr_${key}`); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(`hr_${key}`, JSON.stringify(value));
  },
};

// Init localStorage from fake data on first load
function initStore() {
  if (!LS.get('_initialized', false)) {
    LS.set('employees', EMPLOYEES);
    LS.set('departments', DEPARTMENTS);
    LS.set('attendance_today', ATTENDANCE_TODAY);
    LS.set('attendance_history', ATTENDANCE_HISTORY);
    LS.set('performance', PERFORMANCE);
    LS.set('payroll', PAYROLL);
    LS.set('leaves', LEAVES);
    LS.set('leave_balances', LEAVE_BALANCES);
    LS.set('dashboard', DASHBOARD_STATS);
    LS.set('settings', SETTINGS);
    LS.set('forms', FORMS);
    LS.set('form_responses', FORM_RESPONSES);
    LS.set('_initialized', true);
  }
}
initStore();

// ─── Async wrapper to simulate API delay ────────────────────────────────────────
const delay = (ms = 200) => new Promise(r => setTimeout(r, ms));
const ok = (data, msg = 'Success') => ({ data, message: msg, status: 200 });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ─── Auth API ───────────────────────────────────────────────────────────────────
export const authAPI = {
  async login({ email, password }) {
    await delay(400);
    const user = Object.values(USERS).find(u => u.email === email) || USERS.super_admin;
    const token = 'fake_jwt_token_' + uid();
    LS.set('token', token);
    LS.set('currentUser', user);
    return { data: { user, token }, message: 'Login successful' };
  },
  async register(data) {
    await delay(400);
    const user = { id: 'USR_' + uid(), name: data.name, email: data.email, role: data.role || 'hr_staff', avatar: data.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(), avatarColor: '#7c3aed' };
    LS.set('currentUser', user);
    LS.set('token', 'fake_jwt_token_' + uid());
    return { data: { user, token: LS.get('token') }, message: 'Registered' };
  },
  async me() {
    await delay(100);
    return ok(LS.get('currentUser', USERS.super_admin));
  },
  async updateProfile(data) {
    await delay(300);
    const user = { ...LS.get('currentUser', USERS.super_admin), ...data };
    LS.set('currentUser', user);
    return ok(user);
  },
};

// ─── Employees API ──────────────────────────────────────────────────────────────
export const employeesAPI = {
  async getAll(params = {}) {
    await delay(300);
    let data = LS.get('employees', EMPLOYEES);
    if (params.search) {
      const q = params.search.toLowerCase();
      data = data.filter(e => e.name?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q) || e.employeeCode?.toLowerCase().includes(q) || e.position?.toLowerCase().includes(q));
    }
    if (params.department) data = data.filter(e => e.department === params.department);
    if (params.status) data = data.filter(e => e.status === params.status);
    return ok(data);
  },
  async getById(id) {
    await delay(200);
    const emps = LS.get('employees', EMPLOYEES);
    const emp = emps.find(e => e.id === id);
    if (!emp) throw new Error('Employee not found');
    const perf = LS.get('performance', PERFORMANCE).filter(p => p.employeeId === id);
    const pay = LS.get('payroll', PAYROLL).filter(p => p.employeeId === id);
    const lvs = LS.get('leaves', LEAVES).filter(l => l.employeeId === id);
    const att = LS.get('attendance_history', ATTENDANCE_HISTORY).filter(a => a.employeeId === id).slice(0, 30);
    const bal = LS.get('leave_balances', LEAVE_BALANCES).find(b => b.employeeId === id) || {};
    return ok({ ...emp, performance: perf, payroll: pay.map(p => ({ ...p, period: `${p.year}-${String(p.month).padStart(2,'0')}` })), leaves: lvs, attendance: att, leaveBalance: bal });
  },
  async create(data) {
    await delay(300);
    const emps = LS.get('employees', EMPLOYEES);
    const newEmp = { id: 'EMP_' + uid(), employeeCode: 'NEW-' + (emps.length + 1).toString().padStart(3, '0'), ...data, status: 'active', avatar: data.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(), avatarColor: '#7c3aed' };
    emps.push(newEmp);
    LS.set('employees', emps);
    return ok(newEmp, 'Employee created');
  },
  async update(id, data) {
    await delay(300);
    const emps = LS.get('employees', EMPLOYEES);
    const idx = emps.findIndex(e => e.id === id);
    if (idx === -1) throw new Error('Employee not found');
    emps[idx] = { ...emps[idx], ...data };
    LS.set('employees', emps);
    return ok(emps[idx], 'Employee updated');
  },
  async delete(id) {
    await delay(200);
    let emps = LS.get('employees', EMPLOYEES);
    emps = emps.filter(e => e.id !== id);
    LS.set('employees', emps);
    return ok(null, 'Employee deleted');
  },
  async bulkImport(rows) {
    await delay(500);
    const emps = LS.get('employees', EMPLOYEES);
    rows.forEach((row, i) => {
      emps.push({ id: 'EMP_' + uid() + i, employeeCode: 'IMP-' + (emps.length + 1).toString().padStart(3, '0'), ...row, status: 'active', avatar: (row.name || '??').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(), avatarColor: '#7c3aed' });
    });
    LS.set('employees', emps);
    return { message: `${rows.length} employee(s) imported successfully` };
  },
  async updatePhoto(id, photo) {
    await delay(200);
    const emps = LS.get('employees', EMPLOYEES);
    const idx = emps.findIndex(e => e.id === id);
    if (idx !== -1) { emps[idx].photo = photo; LS.set('employees', emps); }
    return ok(null, 'Photo updated');
  },
};

// ─── Attendance API ─────────────────────────────────────────────────────────────
export const attendanceAPI = {
  async getAll(params = {}) {
    await delay(300);
    let data = LS.get('attendance_history', ATTENDANCE_HISTORY);
    if (params.employeeId) data = data.filter(a => a.employeeId === params.employeeId);
    if (params.department) data = data.filter(a => a.department === params.department);
    return ok(data);
  },
  async getToday() {
    await delay(200);
    return ok(LS.get('attendance_today', ATTENDANCE_TODAY));
  },
  async getHistory(params = {}) {
    await delay(300);
    let data = LS.get('attendance_history', ATTENDANCE_HISTORY);
    if (params.employeeId) data = data.filter(a => a.employeeId === params.employeeId);
    if (params.department) data = data.filter(a => a.department === params.department);
    if (params.date) data = data.filter(a => a.date === params.date);
    return ok(data);
  },
  async checkIn(data) {
    await delay(300);
    const records = LS.get('attendance_today', ATTENDANCE_TODAY);
    const idx = records.findIndex(r => r.employeeId === data.employeeId);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (idx !== -1) {
      records[idx].checkIn = time;
      records[idx].status = 'present';
      records[idx].isLate = now.getHours() >= 9 && now.getMinutes() > 0;
      records[idx].lateMinutes = records[idx].isLate ? now.getMinutes() : 0;
    }
    LS.set('attendance_today', records);
    return ok(records[idx], 'Checked in');
  },
  async checkOut(data) {
    await delay(300);
    const records = LS.get('attendance_today', ATTENDANCE_TODAY);
    const idx = records.findIndex(r => r.employeeId === data.employeeId);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (idx !== -1) {
      records[idx].checkOut = time;
      records[idx].totalHours = 8;
    }
    LS.set('attendance_today', records);
    return ok(records[idx], 'Checked out');
  },
  async manual(data) {
    await delay(300);
    const records = LS.get('attendance_today', ATTENDANCE_TODAY);
    const idx = records.findIndex(r => r.employeeId === data.employeeId);
    if (idx !== -1) {
      records[idx] = { ...records[idx], ...data, method: 'manual', status: 'present' };
    }
    LS.set('attendance_today', records);
    return ok(null, 'Manual entry saved');
  },
  async getSummary(params = {}) {
    await delay(200);
    const history = LS.get('attendance_history', ATTENDANCE_HISTORY);
    const totalDays = new Set(history.map(h => h.date)).size;
    const totalPresent = history.filter(h => h.status === 'present').length;
    const totalLate = history.filter(h => h.isLate).length;
    return ok({ totalDays, totalPresent, totalLate, avgAttendanceRate: totalDays ? Math.round((totalPresent / history.length) * 100) : 0 });
  },
};

// ─── Performance API ────────────────────────────────────────────────────────────
export const performanceAPI = {
  async getAll(params = {}) {
    await delay(300);
    let data = LS.get('performance', PERFORMANCE);
    if (params.period) data = data.filter(p => p.period === params.period);
    if (params.department) data = data.filter(p => p.department === params.department);
    if (params.employeeId) data = data.filter(p => p.employeeId === params.employeeId);
    return ok(data);
  },
  async getOverview() {
    await delay(200);
    const perfs = LS.get('performance', PERFORMANCE);
    return ok({
      totalReviews: perfs.length,
      avgScore: Math.round(perfs.reduce((s, p) => s + p.overallScore, 0) / perfs.length),
      highPerformers: perfs.filter(p => p.overallScore >= 85).length,
      needsImprovement: perfs.filter(p => p.overallScore < 60).length,
    });
  },
  async getById(id) {
    await delay(200);
    const perfs = LS.get('performance', PERFORMANCE);
    return ok(perfs.find(p => p.id === id));
  },
  async create(data) {
    await delay(300);
    const perfs = LS.get('performance', PERFORMANCE);
    const emp = LS.get('employees', EMPLOYEES).find(e => e.id === data.employeeId);
    const newPerf = { id: 'PERF_' + uid(), ...data, employeeName: emp?.name || data.employeeName, department: emp?.department || data.department };
    perfs.push(newPerf);
    LS.set('performance', perfs);
    return ok(newPerf, 'Performance record created');
  },
  async update(id, data) {
    await delay(300);
    const perfs = LS.get('performance', PERFORMANCE);
    const idx = perfs.findIndex(p => p.id === id);
    if (idx === -1) throw new Error('Not found');
    perfs[idx] = { ...perfs[idx], ...data };
    LS.set('performance', perfs);
    return ok(perfs[idx], 'Updated');
  },
  async delete(id) {
    await delay(200);
    let perfs = LS.get('performance', PERFORMANCE);
    perfs = perfs.filter(p => p.id !== id);
    LS.set('performance', perfs);
    return ok(null, 'Deleted');
  },
  async bulkImport(rows) {
    await delay(500);
    const perfs = LS.get('performance', PERFORMANCE);
    rows.forEach(r => perfs.push({ id: 'PERF_' + uid(), ...r }));
    LS.set('performance', perfs);
    return { message: `${rows.length} performance record(s) imported` };
  },
};

// ─── Payroll API ────────────────────────────────────────────────────────────────
export const payrollAPI = {
  async getAll(params = {}) {
    await delay(300);
    let data = LS.get('payroll', PAYROLL);
    if (params.month) data = data.filter(p => p.month === params.month);
    if (params.year) data = data.filter(p => p.year === params.year);
    if (params.department) data = data.filter(p => p.department === params.department);
    return ok(data);
  },
  async generate(params = {}) {
    await delay(500);
    return ok(LS.get('payroll', PAYROLL), 'Payroll generated');
  },
  async update(id, data) {
    await delay(300);
    const payrolls = LS.get('payroll', PAYROLL);
    const idx = payrolls.findIndex(p => p.id === id);
    if (idx !== -1) { payrolls[idx] = { ...payrolls[idx], ...data }; LS.set('payroll', payrolls); }
    return ok(payrolls[idx], 'Updated');
  },
  async payAll() {
    await delay(500);
    const payrolls = LS.get('payroll', PAYROLL);
    payrolls.forEach(p => { p.status = 'paid'; p.paymentDate = new Date().toISOString().split('T')[0]; });
    LS.set('payroll', payrolls);
    return ok(null, 'All employees paid');
  },
};

// ─── Leaves API ─────────────────────────────────────────────────────────────────
export const leavesAPI = {
  async getAll(params = {}) {
    await delay(300);
    let data = LS.get('leaves', LEAVES);
    if (params.status) data = data.filter(l => l.status === params.status);
    if (params.employeeId) data = data.filter(l => l.employeeId === params.employeeId);
    return ok(data);
  },
  async create(data) {
    await delay(300);
    const leaves = LS.get('leaves', LEAVES);
    const emp = LS.get('employees', EMPLOYEES).find(e => e.id === data.employeeId);
    const newLeave = { id: 'LEV_' + uid(), ...data, status: 'pending', appliedDate: new Date().toISOString().split('T')[0], employeeName: emp?.name || data.employeeName, department: emp?.department || data.department, avatar: emp?.avatar || '??', avatarColor: emp?.avatarColor || '#7c3aed' };
    leaves.push(newLeave);
    LS.set('leaves', leaves);
    return ok(newLeave, 'Leave request submitted');
  },
  async approve(id) {
    await delay(300);
    const leaves = LS.get('leaves', LEAVES);
    const idx = leaves.findIndex(l => l.id === id);
    if (idx !== -1) { leaves[idx].status = 'approved'; LS.set('leaves', leaves); }
    return ok(null, 'Leave approved');
  },
  async reject(id) {
    await delay(300);
    const leaves = LS.get('leaves', LEAVES);
    const idx = leaves.findIndex(l => l.id === id);
    if (idx !== -1) { leaves[idx].status = 'rejected'; LS.set('leaves', leaves); }
    return ok(null, 'Leave rejected');
  },
  async delete(id) {
    await delay(200);
    let leaves = LS.get('leaves', LEAVES);
    leaves = leaves.filter(l => l.id !== id);
    LS.set('leaves', leaves);
    return ok(null, 'Deleted');
  },
  async getBalances() {
    await delay(200);
    return ok(LS.get('leave_balances', LEAVE_BALANCES));
  },
};

// ─── Dashboard API ──────────────────────────────────────────────────────────────
export const dashboardAPI = {
  async getStats() {
    await delay(300);
    return ok(LS.get('dashboard', DASHBOARD_STATS));
  },
};

// ─── Departments API ────────────────────────────────────────────────────────────
export const departmentsAPI = {
  async getAll() {
    await delay(200);
    return ok(LS.get('departments', DEPARTMENTS));
  },
  async create(data) {
    await delay(300);
    const depts = LS.get('departments', DEPARTMENTS);
    const newDept = { id: 'DEP_' + uid(), ...data, employeeCount: 0 };
    depts.push(newDept);
    LS.set('departments', depts);
    return ok(newDept, 'Department created');
  },
  async update(id, data) {
    await delay(300);
    const depts = LS.get('departments', DEPARTMENTS);
    const idx = depts.findIndex(d => d.id === id);
    if (idx !== -1) { depts[idx] = { ...depts[idx], ...data }; LS.set('departments', depts); }
    return ok(depts[idx], 'Updated');
  },
  async delete(id) {
    await delay(200);
    let depts = LS.get('departments', DEPARTMENTS);
    depts = depts.filter(d => d.id !== id);
    LS.set('departments', depts);
    return ok(null, 'Deleted');
  },
};

// ─── Settings API ───────────────────────────────────────────────────────────────
export const settingsAPI = {
  async get() {
    await delay(200);
    return ok(LS.get('settings', SETTINGS));
  },
  async update(data) {
    await delay(300);
    const current = LS.get('settings', SETTINGS);
    const updated = { ...current, ...data };
    LS.set('settings', updated);
    return ok(updated, 'Settings updated');
  },
};

// ─── Forms API ──────────────────────────────────────────────────────────────────
export const formsAPI = {
  async getAll() {
    await delay(200);
    return ok(LS.get('forms', FORMS));
  },
  async create(data) {
    await delay(300);
    const forms = LS.get('forms', FORMS);
    const newForm = { id: 'FORM_' + uid(), ...data, submissionCount: 0 };
    forms.push(newForm);
    LS.set('forms', forms);
    return ok(newForm, 'Form created');
  },
  async update(id, data) {
    await delay(300);
    const forms = LS.get('forms', FORMS);
    const idx = forms.findIndex(f => f.id === id);
    if (idx !== -1) { forms[idx] = { ...forms[idx], ...data }; LS.set('forms', forms); }
    return ok(forms[idx], 'Updated');
  },
  async remove(id) {
    await delay(200);
    let forms = LS.get('forms', FORMS);
    forms = forms.filter(f => f.id !== id);
    LS.set('forms', forms);
    const responses = LS.get('form_responses', FORM_RESPONSES);
    delete responses[id];
    LS.set('form_responses', responses);
    return ok(null, 'Deleted');
  },
  async getResponses(formId) {
    await delay(200);
    const all = LS.get('form_responses', FORM_RESPONSES);
    return ok(all[formId] || []);
  },
};

// ─── Public API ─────────────────────────────────────────────────────────────────
export const publicAPI = {
  async getMetrics() {
    await delay(200);
    return ok({ totalEmployees: 22, totalDepartments: 5 });
  },
  async getForm(formId) {
    await delay(200);
    const forms = LS.get('forms', FORMS);
    const form = forms.find(f => f.id === formId);
    return ok(form || null);
  },
  async submitForm(formId, data) {
    await delay(400);
    const responses = LS.get('form_responses', FORM_RESPONSES);
    if (!responses[formId]) responses[formId] = [];
    responses[formId].push({ id: 'R_' + uid(), ...data.data, submittedAt: new Date().toISOString().split('T')[0] });
    LS.set('form_responses', responses);
    const forms = LS.get('forms', FORMS);
    const idx = forms.findIndex(f => f.id === formId);
    if (idx !== -1) { forms[idx].submissionCount = (forms[idx].submissionCount || 0) + 1; LS.set('forms', forms); }
    return ok(null, 'Submitted');
  },
};
