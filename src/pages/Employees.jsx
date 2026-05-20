import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  Users,
  Phone,
  Mail,
  Briefcase,
  LayoutGrid,
  List,
  AlertCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import Header from "../components/Header";
import Modal, { ConfirmModal } from "../components/Modal";
import { employeesAPI, departmentsAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  departmentId: "",
  position: "",
  salary: "",
  hireDate: "",
  phone: "",
  address: "",
  gender: "male",
  nationalId: "",
  birthDate: "",
  status: "active",
  contractType: "full-time",
};

const BE_TO_FE_FIELD = {
  jobTitle: "position",
  basicSalary: "salary",
  joiningDate: "hireDate",
  dateOfBirth: "birthDate",
  employmentType: "contractType",
};

export default function Employees() {
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission } = useAuth();
  const canWrite = hasPermission("employee:create");
  const canEdit = hasPermission("employee:update");
  const canDelete = hasPermission("employee:delete");
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get("search") || "",
  );
  const [filterDept, setFilterDept] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [showModal, setShowModal] = useState(false);
  const [editEmp, setEditEmp] = useState(null);
  const [deleteEmp, setDeleteEmp] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [originalForm, setOriginalForm] = useState(INITIAL_FORM);
  const [editLoading, setEditLoading] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      employeesAPI.getAll({
        search,
        department: filterDept,
        status: filterStatus,
      }),
      departmentsAPI.getAll(),
    ])
      .then(([empRes, deptRes]) => {
        setEmployees(empRes.data || []);
        setDepartments(deptRes.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const urlSearch = new URLSearchParams(location.search).get("search") || "";
    setSearch(urlSearch);
  }, [location.search]);

  useEffect(() => {
    fetchData();
  }, [search, filterDept, filterStatus]);

  const openEdit = async (emp) => {
    setEditEmp(emp);
    setFieldErrors({});
    setForm(INITIAL_FORM);
    setShowModal(true);
    setEditLoading(true);
    try {
      const res = await employeesAPI.getById(emp.id);
      const e = res.data;
      const populated = {
        firstName: e.firstName || "",
        lastName: e.lastName || "",
        email: e.email || "",
        password: "",
        departmentId: e.departmentId || "",
        position: e.position || "",
        salary: e.salary ?? "",
        hireDate: e.hireDate || "",
        phone: e.phone || "",
        address: e.address || "",
        gender: e.gender || "male",
        nationalId: e.nationalId || "",
        birthDate: e.birthDate || "",
        status: e.status || "active",
        contractType: e.contractType || "full-time",
      };
      setForm(populated);
      setOriginalForm(populated);
    } catch (err) {
      toast.error("Failed to load employee data");
      setShowModal(false);
    } finally {
      setEditLoading(false);
    }
  };

  const setField = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (fieldErrors[k])
      setFieldErrors((fe) => {
        const { [k]: _, ...rest } = fe;
        return rest;
      });
  };
  const errStyle = (k) =>
    fieldErrors[k] ? { borderColor: "#f87171" } : undefined;
  const ErrMsg = ({ field }) =>
    fieldErrors[field] ? (
      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
        <AlertCircle className="w-3 h-3 flex-shrink-0" />
        {fieldErrors[field]}
      </p>
    ) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      // Only send changed fields
      const changes = {};
      for (const key of Object.keys(form)) {
        if (key === "password" || key === "email") continue;
        if (String(form[key] ?? "") !== String(originalForm[key] ?? "")) {
          changes[key] = form[key];
        }
      }
      if (Object.keys(changes).length === 0) {
        toast("No changes to save");
        setShowModal(false);
        setSaving(false);
        return;
      }
      await employeesAPI.update(editEmp.id, changes);
      toast.success("Employee updated successfully");
      setShowModal(false);
      fetchData();
    } catch (err) {
      if (err.errors && Array.isArray(err.errors)) {
        const fe = {};
        err.errors.forEach((e) => {
          const field = BE_TO_FE_FIELD[e.field] || e.field;
          fe[field] = e.message;
        });
        setFieldErrors(fe);
      }
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await employeesAPI.delete(deleteEmp.id);
      toast.success("Employee deleted");
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const statusBadge = (status) => {
    const map = {
      active: "badge-active",
      "on-leave": "badge-leave",
      inactive: "badge-inactive",
    };
    const labels = {
      active: "Active",
      "on-leave": "On Leave",
      inactive: "Inactive",
    };
    return (
      <span className={map[status] || "badge-inactive"}>
        {labels[status] || status}
      </span>
    );
  };

  const totalSalary = employees.reduce(
    (s, e) => s + (Number(e.salary) || 0),
    0,
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Employees" subtitle="Manage your workforce" />
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: "Total",
              value: employees.length,
              color:
                "text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20",
            },
            {
              label: "Active",
              value: employees.filter((e) => e.status === "active").length,
              color:
                "text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20",
            },
            {
              label: "On Leave",
              value: employees.filter((e) => e.status === "on-leave").length,
              color:
                "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20",
            },
            {
              label: "Total Payroll",
              value: `${totalSalary.toLocaleString()} EGP`,
              color:
                "text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20",
            },
          ].map((item, i) => (
            <div key={i} className="card p-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {item.label}
              </p>
              <p
                className={`text-xl font-bold mt-1 ${item.color.split(" ")[0]}`}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex gap-3 flex-wrap w-full sm:w-auto">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search employees..."
                  className="input-field pl-9 w-52"
                />
              </div>
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="input-field w-44"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="input-field w-36"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="on-leave">On Leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="flex gap-2 ml-auto">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg border ${viewMode === "grid" ? "bg-purple-700 text-white border-purple-700" : "bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700"}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg border ${viewMode === "list" ? "bg-purple-700 text-white border-purple-700" : "bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700"}`}
              >
                <List size={16} />
              </button>

              <button
                onClick={() => navigate("/employees/add")}
                className="btn-primary"
              >
                <Plus size={16} /> Add Employee
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin"></div>
          </div>
        ) : employees.length === 0 ? (
          <div className="card text-center py-16">
            <Users
              size={48}
              className="mx-auto text-gray-300 dark:text-gray-600 mb-3"
            />
            <p className="text-gray-500 dark:text-gray-400 font-medium">
              No employees found
            </p>
            {canWrite && (
              <button
                onClick={() => navigate("/employees/add")}
                className="btn-primary mt-4 mx-auto"
              >
                Add First Employee
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {employees.map((emp) => (
              <div
                key={emp.id}
                className="card hover:shadow-card-hover transition-all duration-300 group animate-fade-in"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="avatar-lg"
                      style={{ backgroundColor: emp.avatarColor || "#7c3aed" }}
                    >
                      {emp.avatar || emp.name?.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">
                        {emp.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {emp.employeeCode}
                      </p>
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
                  <span className="text-sm font-bold text-purple-700 dark:text-purple-400">
                    {Number(emp.salary).toLocaleString()}{" "}
                    <span className="text-xs font-normal text-gray-400 dark:text-gray-400">
                      EGP
                    </span>
                  </span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      to={`/employees/${emp.id}`}
                      className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600"
                    >
                      <Eye size={15} />
                    </Link>
                    {canEdit && (
                      <button
                        onClick={() => openEdit(emp)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"
                      >
                        <Edit size={15} />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => setDeleteEmp(emp)}
                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"
                      >
                        <Trash2 size={15} />
                      </button>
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
                  {[
                    "Employee",
                    "Department",
                    "Position",
                    "Salary",
                    "Hire Date",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th key={h} className="table-header">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {employees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div
                          className="avatar"
                          style={{
                            backgroundColor: emp.avatarColor || "#7c3aed",
                          }}
                        >
                          {emp.avatar ||
                            emp.name?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-gray-200">
                            {emp.name}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-400">
                            {emp.employeeCode}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">{emp.department}</td>
                    <td className="table-cell">{emp.position}</td>
                    <td className="table-cell font-semibold text-purple-700 dark:text-purple-400">
                      {Number(emp.salary).toLocaleString()} EGP
                    </td>
                    <td className="table-cell">{emp.hireDate}</td>
                    <td className="table-cell">{statusBadge(emp.status)}</td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Link
                          to={`/employees/${emp.id}`}
                          className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600"
                        >
                          <Eye size={14} />
                        </Link>
                        {canEdit && (
                          <button
                            onClick={() => openEdit(emp)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"
                          >
                            <Edit size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => setDeleteEmp(emp)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"
                          >
                            <Trash2 size={14} />
                          </button>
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

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setFieldErrors({});
        }}
        title={`Edit: ${editEmp?.name || "Employee"}`}
        size="lg"
      >
        {editLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">
                Personal Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">First Name *</label>
                  <input
                    required
                    value={form.firstName}
                    onChange={setField("firstName")}
                    className="input-field"
                    style={errStyle("firstName")}
                    placeholder="Ahmed"
                  />
                  <ErrMsg field="firstName" />
                </div>
                <div>
                  <label className="form-label">Last Name *</label>
                  <input
                    required
                    value={form.lastName}
                    onChange={setField("lastName")}
                    className="input-field"
                    style={errStyle("lastName")}
                    placeholder="Hassan"
                  />
                  <ErrMsg field="lastName" />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    className="input-field bg-gray-50 dark:bg-gray-800 cursor-not-allowed"
                    disabled
                  />
                </div>
                <div>
                  <label className="form-label">Gender</label>
                  <select
                    value={form.gender}
                    onChange={setField("gender")}
                    className="input-field"
                    style={errStyle("gender")}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <ErrMsg field="gender" />
                </div>
                <div>
                  <label className="form-label">National ID</label>
                  <input
                    value={form.nationalId}
                    onChange={setField("nationalId")}
                    className="input-field"
                    style={errStyle("nationalId")}
                    placeholder="29001154321001"
                  />
                  <ErrMsg field="nationalId" />
                </div>
                <div>
                  <label className="form-label">Birth Date</label>
                  <input
                    type="date"
                    value={form.birthDate}
                    onChange={setField("birthDate")}
                    className="input-field"
                    style={errStyle("birthDate")}
                  />
                  <ErrMsg field="birthDate" />
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input
                    value={form.phone}
                    onChange={setField("phone")}
                    className="input-field"
                    style={errStyle("phone")}
                    placeholder="+20-100-000-0000"
                  />
                  <ErrMsg field="phone" />
                </div>
                <div className="sm:col-span-2">
                  <label className="form-label">Address</label>
                  <input
                    value={form.address}
                    onChange={setField("address")}
                    className="input-field"
                    style={errStyle("address")}
                    placeholder="Cairo, Egypt"
                  />
                  <ErrMsg field="address" />
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">
                Job Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Department</label>
                  <select
                    value={form.departmentId}
                    onChange={setField("departmentId")}
                    className="input-field"
                    style={errStyle("departmentId")}
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <ErrMsg field="departmentId" />
                </div>
                <div>
                  <label className="form-label">Position *</label>
                  <input
                    required
                    value={form.position}
                    onChange={setField("position")}
                    className="input-field"
                    style={errStyle("position")}
                    placeholder="Senior Developer"
                  />
                  <ErrMsg field="position" />
                </div>
                <div>
                  <label className="form-label">Salary (EGP) *</label>
                  <input
                    required
                    type="number"
                    value={form.salary}
                    onChange={setField("salary")}
                    className="input-field"
                    style={errStyle("salary")}
                    placeholder="15000"
                  />
                  <ErrMsg field="salary" />
                </div>
                <div>
                  <label className="form-label">Hire Date *</label>
                  <input
                    required
                    type="date"
                    value={form.hireDate}
                    onChange={setField("hireDate")}
                    className="input-field"
                    style={errStyle("hireDate")}
                  />
                  <ErrMsg field="hireDate" />
                </div>
                <div>
                  <label className="form-label">Employment Type</label>
                  <select
                    value={form.contractType}
                    onChange={setField("contractType")}
                    className="input-field"
                    style={errStyle("contractType")}
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="intern">Intern</option>
                  </select>
                  <ErrMsg field="contractType" />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select
                    value={form.status}
                    onChange={setField("status")}
                    className="input-field"
                    style={errStyle("status")}
                  >
                    <option value="active">Active</option>
                    <option value="on-leave">On Leave</option>
                    <option value="inactive">Inactive</option>
                    <option value="probation">Probation</option>
                  </select>
                  <ErrMsg field="status" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setFieldErrors({});
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex-1 justify-center"
              >
                {saving ? "Saving..." : "Update Employee"}
              </button>
            </div>
          </form>
        )}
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
