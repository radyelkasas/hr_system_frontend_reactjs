import api, {
  setAccessToken,
  setRefreshToken,
  getRefreshToken,
  clearTokens,
} from './axios';

import {
  DEPARTMENTS, EMPLOYEES, ATTENDANCE_TODAY, ATTENDANCE_HISTORY,
  PERFORMANCE, PAYROLL, LEAVES, LEAVE_BALANCES, DASHBOARD_STATS,
  SETTINGS, FORMS, FORM_RESPONSES,
} from '../data/fakeData';

// ─── Role Mapping (backend → frontend) ──────────────────────────────────────
const ROLE_MAP = {
  SUPER_ADMIN: 'super_admin',
  HR_ADMIN: 'hr_admin',
  HR_MANAGER: 'hr_manager',
  DEPARTMENT_MANAGER: 'dept_manager',
  EMPLOYEE: 'employee',
  FINANCE_OFFICER: 'finance',
  VIEWER: 'viewer',
};

function normalizeUser(backendUser) {
  if (!backendUser) return null;
  const { employee, ...rest } = backendUser;
  return {
    id: rest.id,
    email: rest.email,
    role: ROLE_MAP[rest.role] || rest.role?.toLowerCase(),
    isActive: rest.isActive,
    lastLogin: rest.lastLogin,
    // Pass through permissions if the backend includes them on the user object
    permissions: rest.permissions || [],
    name: employee
      ? `${employee.firstName} ${employee.lastName}`
      : rest.email,
    firstName: employee?.firstName,
    lastName: employee?.lastName,
    avatar: employee
      ? `${employee.firstName[0]}${employee.lastName[0]}`.toUpperCase()
      : rest.email.substring(0, 2).toUpperCase(),
    avatarColor: '#7c3aed',
    photoUrl: employee?.photoUrl,
    employeeId: employee?.employeeId,
    departmentId: employee?.departmentId,
    jobTitle: employee?.jobTitle,
    employee,
  };
}

// ─── Employee normalization (backend → frontend display) ─────────────────────
const STATUS_TO_FE = { ACTIVE: 'active', INACTIVE: 'inactive', ON_LEAVE: 'on-leave', TERMINATED: 'terminated', PROBATION: 'probation' };
const STATUS_TO_BE = { active: 'ACTIVE', inactive: 'INACTIVE', 'on-leave': 'ON_LEAVE', terminated: 'TERMINATED', probation: 'PROBATION' };
const EMPTYPE_TO_FE = { FULL_TIME: 'full-time', PART_TIME: 'part-time', CONTRACT: 'contract', INTERN: 'intern' };
const EMPTYPE_TO_BE = { 'full-time': 'FULL_TIME', 'part-time': 'PART_TIME', contract: 'CONTRACT', intern: 'INTERN' };

function normalizeEmployee(emp) {
  if (!emp) return null;
  const dateStr = (v) => v ? v.split('T')[0] : '';
  return {
    ...emp,
    name: `${emp.firstName} ${emp.lastName}`,
    employeeCode: emp.employeeId,
    department: emp.department?.name || '',
    departmentId: emp.department?.id || emp.departmentId || '',
    position: emp.jobTitle,
    salary: emp.basicSalary,
    hireDate: dateStr(emp.joiningDate),
    status: STATUS_TO_FE[emp.status] || emp.status?.toLowerCase(),
    contractType: EMPTYPE_TO_FE[emp.employmentType] || emp.employmentType?.toLowerCase(),
    realContractType: emp.contractType,
    gender: emp.gender?.toLowerCase(),
    birthDate: dateStr(emp.dateOfBirth),
    email: emp.user?.email || '',
    avatar: emp.firstName && emp.lastName
      ? `${emp.firstName[0]}${emp.lastName[0]}`.toUpperCase() : '??',
    avatarColor: '#7c3aed',
    photo: emp.photoUrl,
    emergencyName: emp.emergencyContacts?.[0]?.name || '',
    emergencyContact: emp.emergencyContacts?.[0]?.phone || '',
    managerName: emp.manager ? `${emp.manager.firstName} ${emp.manager.lastName}` : '',
    managerId: emp.manager?.id || '',
    emergencyContacts: emp.emergencyContacts || [],
    documents: emp.documents || [],
    performance: [],
    payroll: [],
    leaves: [],
    attendance: [],
    leaveBalance: {},
  };
}

function denormalizeEmployee(data) {
  const p = {};
  if (data.firstName) p.firstName = data.firstName;
  if (data.lastName) p.lastName = data.lastName;
  if (data.name && !data.firstName) {
    const parts = data.name.trim().split(/\s+/);
    p.firstName = parts[0];
    p.lastName = parts.slice(1).join(' ') || parts[0];
  }
  if (data.email) p.email = data.email;
  if (data.password) p.password = data.password;
  if (data.position) p.jobTitle = data.position;
  if (data.jobTitle) p.jobTitle = data.jobTitle;
  if (data.salary !== undefined && data.salary !== '') p.basicSalary = Number(data.salary);
  if (data.basicSalary !== undefined) p.basicSalary = Number(data.basicSalary);
  if (data.housingAllowance !== undefined) p.housingAllowance = Number(data.housingAllowance);
  if (data.transportAllowance !== undefined) p.transportAllowance = Number(data.transportAllowance);
  if (data.phone) p.phone = data.phone;
  if (data.address) p.address = data.address;
  if (data.nationalId) p.nationalId = data.nationalId;
  if (data.gender) p.gender = data.gender.toUpperCase();
  if (data.hireDate) p.joiningDate = data.hireDate;
  if (data.joiningDate) p.joiningDate = data.joiningDate;
  if (data.birthDate) p.dateOfBirth = data.birthDate;
  if (data.dateOfBirth) p.dateOfBirth = data.dateOfBirth;
  if (data.departmentId) p.departmentId = data.departmentId;
  if (data.managerId) p.managerId = data.managerId;
  if (data.probationEnd) p.probationEnd = data.probationEnd;
  if (data.contractEnd) p.contractEnd = data.contractEnd;
  if (data.status) p.status = STATUS_TO_BE[data.status] || data.status.toUpperCase().replace('-', '_');
  if (data.contractType && EMPTYPE_TO_BE[data.contractType]) p.employmentType = EMPTYPE_TO_BE[data.contractType];
  if (data.employmentType) p.employmentType = data.employmentType;
  if (data.role) {
    const REV = { super_admin: 'SUPER_ADMIN', hr_admin: 'HR_ADMIN', hr_manager: 'HR_MANAGER', dept_manager: 'DEPARTMENT_MANAGER', employee: 'EMPLOYEE', finance: 'FINANCE_OFFICER', viewer: 'VIEWER' };
    p.role = REV[data.role] || data.role;
  }
  return p;
}

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — Auth
// ═══════════════════════════════════════════════════════════════════════════════
export const authAPI = {
  async login({ email, password }) {
    const { data: res } = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user } = res.data;
    setAccessToken(accessToken);
    setRefreshToken(refreshToken);
    const normalizedUser = normalizeUser(user);
    localStorage.setItem('hr_user', JSON.stringify(normalizedUser));
    return { data: { user: normalizedUser, accessToken, refreshToken }, message: res.message };
  },

  async me() {
    const { data: res } = await api.get('/auth/me');
    const normalizedUser = normalizeUser(res.data);
    return { data: normalizedUser, message: res.message };
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      clearTokens();
    }
  },

  async refreshToken() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error('No refresh token available');
    const { data: res } = await api.post('/auth/refresh-token', { refreshToken });
    setAccessToken(res.data.accessToken);
    setRefreshToken(res.data.refreshToken);
    return res.data;
  },

  async forgotPassword(email) {
    const { data: res } = await api.post('/auth/forgot-password', { email });
    return { data: res.data, message: res.message };
  },

  async resetPassword({ token, password }) {
    const { data: res } = await api.post('/auth/reset-password', { token, password });
    return { data: res.data, message: res.message };
  },

  async changePassword({ currentPassword, newPassword }) {
    const { data: res } = await api.post('/auth/change-password', { currentPassword, newPassword });
    return { data: res.data, message: res.message };
  },

  async toggleUserStatus(userId) {
    const { data: res } = await api.patch(`/auth/users/${userId}/toggle-status`);
    return { data: res.data, message: res.message };
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — Notifications
// ═══════════════════════════════════════════════════════════════════════════════
export const notificationsAPI = {
  async getAll(params = {}) {
    const { data: res } = await api.get('/notifications', { params });
    return { data: res.data, message: res.message, meta: res.meta };
  },

  async getUnreadCount() {
    const { data: res } = await api.get('/notifications/unread-count');
    return { data: res.data, message: res.message };
  },

  async markAsRead(id) {
    const { data: res } = await api.patch(`/notifications/${id}/read`);
    return { data: res.data, message: res.message };
  },

  async markAllAsRead() {
    const { data: res } = await api.patch('/notifications/read-all');
    return { data: res.data, message: res.message };
  },

  async delete(id) {
    const { data: res } = await api.delete(`/notifications/${id}`);
    return { data: res.data, message: res.message };
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// MOCK APIs — (kept until backend endpoints are available)
// ═══════════════════════════════════════════════════════════════════════════════

// ─── LocalStorage helpers ───────────────────────────────────────────────────
const LS = {
  get(key, fallback) {
    try { const v = localStorage.getItem(`hr_${key}`); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(`hr_${key}`, JSON.stringify(value));
  },
};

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

const delay = (ms = 200) => new Promise(r => setTimeout(r, ms));
const ok = (data, msg = 'Success') => ({ data, message: msg, status: 200 });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — Employees
// ═══════════════════════════════════════════════════════════════════════════════
export const employeesAPI = {
  async getAll(params = {}) {
    const q = {};
    if (params.search) q.search = params.search;
    if (params.department) q.departmentId = params.department;
    if (params.status) q.status = STATUS_TO_BE[params.status] || params.status;
    if (params.page) q.page = params.page;
    if (params.limit) q.limit = params.limit;
    if (params.sortBy) q.sortBy = params.sortBy;
    if (params.sortOrder) q.sortOrder = params.sortOrder;
    if (params.employmentType) q.employmentType = params.employmentType;
    const { data: res } = await api.get('/employees', { params: q });
    return { data: (res.data || []).map(normalizeEmployee), message: res.message, meta: res.meta };
  },

  async getById(id) {
    const { data: res } = await api.get(`/employees/${id}`);
    return { data: normalizeEmployee(res.data), message: res.message };
  },

  async create(data) {
    const payload = denormalizeEmployee(data);
    if (!payload.role) payload.role = 'EMPLOYEE';
    if (!payload.employmentType) payload.employmentType = 'FULL_TIME';
    if (!payload.contractType) payload.contractType = 'PERMANENT';
    const { data: res } = await api.post('/employees', payload);
    // Create returns user-centric response with nested employee
    const emp = res.data?.employee ? normalizeEmployee({
      ...res.data.employee,
      user: { id: res.data.id, email: res.data.email, role: res.data.role, isActive: res.data.isActive },
    }) : res.data;
    return { data: emp, message: res.message };
  },

  async update(id, data) {
    const payload = denormalizeEmployee(data);
    // Remove fields that don't belong in employee update
    delete payload.email;
    delete payload.password;
    delete payload.role;
    const { data: res } = await api.put(`/employees/${id}`, payload);
    return { data: normalizeEmployee(res.data), message: res.message };
  },

  async delete(id) {
    const { data: res } = await api.delete(`/employees/${id}`);
    return { data: res.data, message: res.message };
  },

  async uploadPhoto(id, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data: res } = await api.post(`/employees/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { data: res.data, message: res.message };
  },

  async uploadDocument(id, { file, name, type, expiryDate }) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    formData.append('type', type);
    if (expiryDate) formData.append('expiryDate', expiryDate);
    const { data: res } = await api.post(`/employees/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { data: res.data, message: res.message };
  },

  async getDocuments(id) {
    const { data: res } = await api.get(`/employees/${id}/documents`);
    return { data: res.data, message: res.message };
  },

  async createEmergencyContact(id, data) {
    const { data: res } = await api.post(`/employees/${id}/emergency-contacts`, data);
    return { data: res.data, message: res.message };
  },

  async getEmergencyContacts(id) {
    const { data: res } = await api.get(`/employees/${id}/emergency-contacts`);
    return { data: res.data, message: res.message };
  },

  async updateEmergencyContact(id, contactId, data) {
    const { data: res } = await api.put(`/employees/${id}/emergency-contacts/${contactId}`, data);
    return { data: res.data, message: res.message };
  },

  async deleteEmergencyContact(id, contactId) {
    const { data: res } = await api.delete(`/employees/${id}/emergency-contacts/${contactId}`);
    return { data: res.data, message: res.message };
  },

  async bulkImport(rows) {
    const results = [];
    const errors = [];
    for (let i = 0; i < rows.length; i++) {
      try {
        const payload = denormalizeEmployee(rows[i]);
        if (!payload.role) payload.role = 'EMPLOYEE';
        if (!payload.employmentType) payload.employmentType = 'FULL_TIME';
        if (!payload.contractType) payload.contractType = 'PERMANENT';
        if (!payload.password) payload.password = 'Temp@1234';
        await api.post('/employees', payload);
        results.push(i);
      } catch (err) {
        errors.push({ row: i + 1, message: err.message });
      }
    }
    if (errors.length > 0 && results.length === 0) {
      throw new Error(`Import failed. Row ${errors[0].row}: ${errors[0].message}`);
    }
    return { message: `${results.length} employee(s) imported successfully${errors.length ? `, ${errors.length} failed` : ''}` };
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — RBAC (Roles)
// ═══════════════════════════════════════════════════════════════════════════════
export const rolesAPI = {
  async getAll(params = {}) {
    const { data: res } = await api.get('/users/roles', { params });
    return { data: res.data, message: res.message, meta: res.meta };
  },

  async getById(id) {
    const { data: res } = await api.get(`/users/roles/${id}`);
    return { data: res.data, message: res.message };
  },

  async create(data) {
    const { data: res } = await api.post('/users/roles', data);
    return { data: res.data, message: res.message };
  },

  async update(id, data) {
    const { data: res } = await api.put(`/users/roles/${id}`, data);
    return { data: res.data, message: res.message };
  },

  async delete(id) {
    const { data: res } = await api.delete(`/users/roles/${id}`);
    return { data: res.data, message: res.message };
  },
};

// ─── Attendance API (mock) ──────────────────────────────────────────────────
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

// ─── Performance API (mock) ─────────────────────────────────────────────────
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

// ─── Payroll API (mock) ─────────────────────────────────────────────────────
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

// ─── Leaves API (mock) ──────────────────────────────────────────────────────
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

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — Dashboard
// ═══════════════════════════════════════════════════════════════════════════════
function formatDayLabel(dateStr) {
  if (!dateStr) return '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const d = new Date(dateStr + 'T00:00:00');
  return days[d.getDay()];
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const then = new Date(dateStr);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString();
}

function normalizeDashboard(data) {
  if (!data) return {};
  const actMap = {
    'CREATE:Leave': 'submitted a leave request',
    'UPDATE:Leave': 'updated a leave request',
    'DELETE:Leave': 'cancelled a leave request',
    'CREATE:Employee': 'added a new employee',
    'UPDATE:Employee': 'updated an employee profile',
    'DELETE:Employee': 'removed an employee',
    'LOGIN:User': 'logged in',
    'CREATE:Payroll': 'created a payroll entry',
    'UPDATE:Payroll': 'updated payroll',
  };
  const iconMap = { Leave: 'calendar', Employee: 'users', User: 'clock', Payroll: 'dollar' };
  return {
    totalEmployees: data.employees?.totalEmployees || 0,
    activeEmployees: data.employees?.activeEmployees || 0,
    presentToday: data.attendance?.presentToday || 0,
    absentToday: data.attendance?.absentToday || 0,
    lateToday: data.attendance?.lateToday || 0,
    onLeave: data.employees?.onLeaveToday || 0,
    pendingLeaves: data.pendingRequests?.pendingLeaveRequests || 0,
    pendingAbsenceReports: data.pendingRequests?.pendingAbsenceReports || 0,
    avgPerformance: 0,
    totalPayroll: 0,
    performanceByDept: [],
    ratingDist: {},
    announcements: [],
    departmentData: (data.departmentDistribution || []).map(d => ({
      id: d.departmentId,
      name: d.departmentName,
      value: d.employeeCount,
    })),
    attendanceTrend: (data.attendanceTrend || []).map(t => ({
      day: formatDayLabel(t.date),
      present: t.presentCount,
      absent: t.absentCount,
      late: t.lateCount,
    })),
    recentActivities: (data.recentActivities || []).map(a => {
      const name = a.user?.employee
        ? `${a.user.employee.firstName} ${a.user.employee.lastName}`
        : a.user?.email || 'System';
      const key = `${a.action}:${a.entity}`;
      const desc = actMap[key] || `${a.action.toLowerCase()}d a ${a.entity.toLowerCase()}`;
      return {
        id: a.id,
        icon: iconMap[a.entity] || 'clock',
        message: `${name} ${desc}`,
        time: formatTimeAgo(a.createdAt),
      };
    }),
    department: data.department || null,
  };
}

export const dashboardAPI = {
  async getFullDashboard() {
    const { data: res } = await api.get('/dashboard');
    return { data: normalizeDashboard(res.data), message: res.message };
  },
  async getDepartmentDashboard(departmentId) {
    const { data: res } = await api.get(`/dashboard/department/${departmentId}`);
    return { data: normalizeDashboard(res.data), message: res.message };
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// REAL API — Departments
// ═══════════════════════════════════════════════════════════════════════════════
function normalizeDepartment(dept) {
  if (!dept) return null;
  return {
    ...dept,
    employeeCount: dept._count?.employees ?? 0,
    manager: dept.manager
      ? `${dept.manager.firstName} ${dept.manager.lastName}`
      : null,
    managerObj: dept.manager || null,
  };
}

export const departmentsAPI = {
  async getAll(params = {}) {
    const { data: res } = await api.get('/departments', { params });
    return { data: (res.data || []).map(normalizeDepartment), message: res.message, meta: res.meta };
  },
  async getById(id) {
    const { data: res } = await api.get(`/departments/${id}`);
    return { data: normalizeDepartment(res.data), message: res.message };
  },
  async create(data) {
    const { color, ...payload } = data;
    const { data: res } = await api.post('/departments', payload);
    return { data: normalizeDepartment(res.data), message: res.message };
  },
  async update(id, data) {
    const { color, ...payload } = data;
    const { data: res } = await api.put(`/departments/${id}`, payload);
    return { data: normalizeDepartment(res.data), message: res.message };
  },
  async delete(id) {
    const { data: res } = await api.delete(`/departments/${id}`);
    return { data: res.data, message: res.message };
  },
  async assignManager(id, managerId) {
    const { data: res } = await api.patch(`/departments/${id}/manager`, { managerId });
    return { data: normalizeDepartment(res.data), message: res.message };
  },
};

// ─── Settings API (mock) ────────────────────────────────────────────────────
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

// ─── Forms API (mock) ───────────────────────────────────────────────────────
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

// ─── Public API (mock) ─────────────────────────────────────────────────────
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
