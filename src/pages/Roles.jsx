import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Shield,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  Lock,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  Loader2,
  X,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import Header from "../components/Header";
import Modal, { ConfirmModal } from "../components/Modal";
import { rolesAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";

// ─── Permission matrix ──────────────────────────────────────────────────────
const MODULES = [
  { key: "employee", label: "Employee", desc: "Employee profiles and records" },
  { key: "department", label: "Department", desc: "Department structure and management" },
  { key: "attendance", label: "Attendance", desc: "Clock-in/out, timesheets, and logs" },
  { key: "absence", label: "Absence", desc: "Absence tracking and records" },
  { key: "leave", label: "Leave", desc: "Leave requests, balances, and policies" },
  { key: "payroll", label: "Payroll", desc: "Salary processing and compensation" },
  { key: "performance", label: "Performance", desc: "Reviews, goals, and evaluations" },
  { key: "request", label: "Request", desc: "Employee requests and workflows" },
  { key: "notification", label: "Notification", desc: "System notifications and alerts" },
  { key: "report", label: "Report", desc: "Report generation and analytics" },
  { key: "dashboard", label: "Dashboard", desc: "Dashboard widgets and summaries" },
  { key: "user", label: "User", desc: "User accounts and role assignments" },
  { key: "auth", label: "Auth", desc: "Authentication and session management" },
];

const ACTIONS = [
  { key: "create", label: "Create" },
  { key: "read", label: "Read" },
  { key: "update", label: "Update" },
  { key: "delete", label: "Delete" },
  { key: "approve", label: "Approve" },
  { key: "export", label: "Export" },
  { key: "manage", label: "Manage" },
];

const PAGE_SIZES = [10, 20, 50, 100];

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Permission Selector Component ──────────────────────────────────────────
function PermissionSelector({ selected, onChange, disabled }) {
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggle = (perm) => {
    if (disabled) return;
    const next = new Set(selectedSet);
    if (next.has(perm)) next.delete(perm);
    else next.add(perm);
    onChange([...next]);
  };

  const toggleModule = (moduleKey) => {
    if (disabled) return;
    const modulePerms = ACTIONS.map((a) => `${moduleKey}:${a.key}`);
    const allSelected = modulePerms.every((p) => selectedSet.has(p));
    const next = new Set(selectedSet);
    modulePerms.forEach((p) => {
      if (allSelected) next.delete(p);
      else next.add(p);
    });
    onChange([...next]);
  };

  const handleManageToggle = (moduleKey) => {
    if (disabled) return;
    const managePerm = `${moduleKey}:manage`;
    const next = new Set(selectedSet);
    if (next.has(managePerm)) {
      next.delete(managePerm);
    } else {
      next.add(managePerm);
      // When manage is selected, visually hint all actions are implied
      ACTIONS.forEach((a) => next.add(`${moduleKey}:${a.key}`));
    }
    onChange([...next]);
  };

  return (
    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
      {MODULES.map((mod) => {
        const modulePerms = ACTIONS.map((a) => `${mod.key}:${a.key}`);
        const selectedCount = modulePerms.filter((p) => selectedSet.has(p)).length;
        const allSelected = selectedCount === ACTIONS.length;
        const hasManage = selectedSet.has(`${mod.key}:manage`);

        return (
          <div
            key={mod.key}
            className={`rounded-xl border transition-colors ${
              selectedCount > 0
                ? "border-purple-200 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-900/10"
                : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50"
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleModule(mod.key)}
                  disabled={disabled}
                  className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                    disabled
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer"
                  } ${
                    allSelected
                      ? "bg-purple-600 border-purple-600 text-white"
                      : selectedCount > 0
                      ? "bg-purple-200 border-purple-400 dark:bg-purple-800 dark:border-purple-600"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                >
                  {allSelected && <Check size={12} />}
                  {!allSelected && selectedCount > 0 && (
                    <div className="w-2 h-2 bg-purple-600 dark:bg-purple-400 rounded-sm" />
                  )}
                </button>
                <div>
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {mod.label}
                  </span>
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">
                    {selectedCount}/{ACTIONS.length}
                  </span>
                </div>
              </div>
              {hasManage && (
                <span className="text-[10px] font-medium text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/40 px-2 py-0.5 rounded-full">
                  Full Control
                </span>
              )}
            </div>
            <div className="px-4 pb-3 flex flex-wrap gap-2">
              {ACTIONS.map((action) => {
                const perm = `${mod.key}:${action.key}`;
                const isSelected = selectedSet.has(perm);
                const isManage = action.key === "manage";
                return (
                  <button
                    key={perm}
                    type="button"
                    onClick={() =>
                      isManage
                        ? handleManageToggle(mod.key)
                        : toggle(perm)
                    }
                    disabled={disabled}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-all ${
                      disabled
                        ? "cursor-not-allowed opacity-50"
                        : "cursor-pointer"
                    } ${
                      isSelected
                        ? isManage
                          ? "bg-purple-700 text-white border-purple-700"
                          : "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700"
                        : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-700"
                    }`}
                  >
                    {action.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Role Detail View ───────────────────────────────────────────────────────
function RoleDetailView({ role }) {
  if (!role) return null;
  const permsByModule = {};
  (role.permissions || []).forEach((p) => {
    const [mod, action] = p.split(":");
    if (!permsByModule[mod]) permsByModule[mod] = [];
    permsByModule[mod].push(action);
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-gray-400 dark:text-gray-500">Role Name</p>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5 flex items-center gap-2">
            {role.name}
            {role.isSystem && (
              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock size={10} /> System
              </span>
            )}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 dark:text-gray-500">Description</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {role.description || "No description"}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 dark:text-gray-500">Created</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {formatDate(role.createdAt)}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 dark:text-gray-500">Last Updated</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {formatDate(role.updatedAt)}
          </p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">
          Permissions ({role.permissions?.length || 0})
        </h4>
        {Object.keys(permsByModule).length === 0 ? (
          <p className="text-sm text-gray-400">No permissions assigned</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(permsByModule).map(([mod, actions]) => {
              const modInfo = MODULES.find((m) => m.key === mod);
              return (
                <div
                  key={mod}
                  className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl"
                >
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 min-w-[100px]">
                    {modInfo?.label || mod}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {actions.map((action) => (
                      <span
                        key={action}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-md ${
                          action === "manage"
                            ? "bg-purple-600 text-white"
                            : "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"
                        }`}
                      >
                        {action}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Roles Page ────────────────────────────────────────────────────────
export default function Roles() {
  const { user, hasPermission } = useAuth();
  const canWrite = hasPermission("user:create") || user?.role === "super_admin";

  // State
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [editRole, setEditRole] = useState(null);
  const [detailRole, setDetailRole] = useState(null);
  const [deleteRole, setDeleteRole] = useState(null);
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Form
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formPerms, setFormPerms] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch roles
  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit, sortBy, sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await rolesAPI.getAll(params);
      setRoles(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err.message || "Failed to load roles");
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // Sort handler
  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const SortIcon = ({ field }) => {
    if (sortBy !== field) return <ChevronDown size={12} className="text-gray-300" />;
    return sortOrder === "asc" ? (
      <ChevronUp size={12} className="text-purple-600" />
    ) : (
      <ChevronDown size={12} className="text-purple-600" />
    );
  };

  // Open create
  const openCreate = () => {
    setEditRole(null);
    setFormName("");
    setFormDesc("");
    setFormPerms([]);
    setFieldErrors({});
    setShowForm(true);
  };

  // Open edit
  const openEdit = async (role) => {
    setEditRole(role);
    setFieldErrors({});
    setShowForm(true);
    setDetailLoading(true);
    try {
      const res = await rolesAPI.getById(role.id);
      const r = res.data;
      setFormName(r.name || "");
      setFormDesc(r.description || "");
      setFormPerms(r.permissions || []);
    } catch (err) {
      toast.error("Failed to load role details");
      setShowForm(false);
    } finally {
      setDetailLoading(false);
    }
  };

  // Open detail
  const openDetail = async (role) => {
    setShowDetail(true);
    setDetailLoading(true);
    setDetailRole(null);
    try {
      const res = await rolesAPI.getById(role.id);
      setDetailRole(res.data);
    } catch (err) {
      toast.error("Failed to load role details");
      setShowDetail(false);
    } finally {
      setDetailLoading(false);
    }
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});

    // Frontend validation
    const errors = {};
    if (formName.length < 2 || formName.length > 100) {
      errors.name = "Name must be between 2 and 100 characters";
    }
    if (formDesc && formDesc.length > 500) {
      errors.description = "Description must be at most 500 characters";
    }
    if (formPerms.length === 0) {
      errors.permissions = "At least one permission is required";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formName,
        permissions: formPerms,
      };
      if (formDesc) payload.description = formDesc;
      else if (editRole) payload.description = null;

      if (editRole) {
        await rolesAPI.update(editRole.id, payload);
        toast.success("Role updated successfully");
      } else {
        await rolesAPI.create(payload);
        toast.success("Role created successfully");
      }
      setShowForm(false);
      fetchRoles();
    } catch (err) {
      // Handle 409 (name conflict)
      if (err.status === 409) {
        setFieldErrors({ name: "Role name already exists" });
      } else if (err.status === 403) {
        toast.error(err.message || "Cannot modify system roles");
      } else if (err.errors && Array.isArray(err.errors)) {
        const fe = {};
        err.errors.forEach((e) => {
          fe[e.field] = e.message;
        });
        setFieldErrors(fe);
      } else {
        toast.error(err.message || "Failed to save role");
      }
    } finally {
      setSaving(false);
    }
  };

  // Delete
  const handleDelete = async () => {
    try {
      await rolesAPI.delete(deleteRole.id);
      toast.success("Role deleted successfully");
      fetchRoles();
    } catch (err) {
      if (err.status === 403) {
        toast.error("Cannot delete system roles");
      } else {
        toast.error(err.message || "Failed to delete role");
      }
    }
  };

  const errStyle = (k) => (fieldErrors[k] ? { borderColor: "#f87171" } : undefined);
  const ErrMsg = ({ field }) =>
    fieldErrors[field] ? (
      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
        <AlertCircle className="w-3 h-3 flex-shrink-0" />
        {fieldErrors[field]}
      </p>
    ) : null;

  // Stats
  const totalRoles = meta.total;
  const systemRoles = roles.filter((r) => r.isSystem).length;
  const customRoles = roles.filter((r) => !r.isSystem).length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Roles & Permissions" subtitle="Manage access control" />
      <div className="p-6 space-y-5">
        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            {
              label: "Total Roles",
              value: totalRoles,
              color: "text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20",
            },
            {
              label: "System Roles",
              value: systemRoles,
              color: "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20",
            },
            {
              label: "Custom Roles",
              value: customRoles,
              color: "text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20",
            },
          ].map((item, i) => (
            <div key={i} className="card p-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
              <p className={`text-xl font-bold mt-1 ${item.color.split(" ")[0]}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex gap-3 flex-wrap w-full sm:w-auto">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search roles..."
                  className="input-field pl-9 w-56"
                />
              </div>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="input-field w-32"
              >
                {PAGE_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s} per page
                  </option>
                ))}
              </select>
            </div>
            {canWrite && (
              <button onClick={openCreate} className="btn-primary ml-auto">
                <Plus size={16} /> Create Role
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-purple-200 border-t-purple-700 animate-spin" />
          </div>
        ) : roles.length === 0 ? (
          <div className="card text-center py-16">
            <Shield size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No roles found</p>
            {canWrite && (
              <button onClick={openCreate} className="btn-primary mt-4 mx-auto">
                Create First Role
              </button>
            )}
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full">
              <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                <tr>
                  <th
                    className="table-header cursor-pointer select-none"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center gap-1">
                      Role Name <SortIcon field="name" />
                    </div>
                  </th>
                  <th className="table-header">Description</th>
                  <th className="table-header">Permissions</th>
                  <th className="table-header">Type</th>
                  <th
                    className="table-header cursor-pointer select-none"
                    onClick={() => handleSort("createdAt")}
                  >
                    <div className="flex items-center gap-1">
                      Created <SortIcon field="createdAt" />
                    </div>
                  </th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {roles.map((role) => (
                  <tr
                    key={role.id}
                    className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            role.isSystem
                              ? "bg-amber-50 dark:bg-amber-900/30"
                              : "bg-purple-50 dark:bg-purple-900/30"
                          }`}
                        >
                          {role.isSystem ? (
                            <Lock size={16} className="text-amber-600 dark:text-amber-400" />
                          ) : (
                            <Shield size={16} className="text-purple-600 dark:text-purple-400" />
                          )}
                        </div>
                        <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
                          {role.name}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="text-gray-500 dark:text-gray-400 text-sm line-clamp-1 max-w-[200px]">
                        {role.description || "—"}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className="text-sm font-medium text-purple-700 dark:text-purple-400">
                        {role.permissions?.length || 0}
                      </span>
                    </td>
                    <td className="table-cell">
                      {role.isSystem ? (
                        <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Lock size={10} /> System
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
                          Custom
                        </span>
                      )}
                    </td>
                    <td className="table-cell text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(role.createdAt)}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => openDetail(role)}
                          className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600"
                          title="View details"
                        >
                          <Eye size={14} />
                        </button>
                        {canWrite && !role.isSystem && (
                          <>
                            <button
                              onClick={() => openEdit(role)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"
                              title="Edit role"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              onClick={() => setDeleteRole(role)}
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"
                              title="Delete role"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                        {role.isSystem && canWrite && (
                          <span className="p-1.5 text-gray-300 dark:text-gray-600" title="System roles cannot be modified">
                            <Lock size={14} />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {meta.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Showing {(meta.page - 1) * meta.limit + 1}–
                  {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} roles
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 dark:text-gray-400"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
                    .filter(
                      (p) =>
                        p === 1 ||
                        p === meta.totalPages ||
                        Math.abs(p - page) <= 1
                    )
                    .reduce((acc, p, idx, arr) => {
                      if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((item, idx) =>
                      item === "..." ? (
                        <span key={`dots-${idx}`} className="px-2 text-xs text-gray-400">
                          ...
                        </span>
                      ) : (
                        <button
                          key={item}
                          onClick={() => setPage(item)}
                          className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                            page === item
                              ? "bg-purple-600 text-white"
                              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}
                  <button
                    onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                    disabled={page >= meta.totalPages}
                    className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 dark:text-gray-400"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setFieldErrors({});
        }}
        title={editRole ? `Edit: ${editRole.name}` : "Create New Role"}
        size="lg"
      >
        {detailLoading && editRole ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800">
                Role Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">
                    Role Name *
                    <span className="text-gray-400 font-normal ml-1">
                      ({formName.length}/100)
                    </span>
                  </label>
                  <input
                    required
                    value={formName}
                    onChange={(e) => {
                      setFormName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((fe) => {
                          const { name, ...rest } = fe;
                          return rest;
                        });
                      }
                    }}
                    maxLength={100}
                    minLength={2}
                    className="input-field"
                    style={errStyle("name")}
                    placeholder="e.g. Leave Manager"
                  />
                  <ErrMsg field="name" />
                </div>
                <div>
                  <label className="form-label">
                    Description
                    <span className="text-gray-400 font-normal ml-1">
                      ({formDesc.length}/500)
                    </span>
                  </label>
                  <input
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    maxLength={500}
                    className="input-field"
                    style={errStyle("description")}
                    placeholder="Optional role description"
                  />
                  <ErrMsg field="description" />
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 pb-2 border-b border-purple-100 dark:border-purple-800 flex items-center justify-between">
                <span>
                  Permissions *
                  <span className="text-gray-400 font-normal ml-1">
                    ({formPerms.length} selected)
                  </span>
                </span>
                {formPerms.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFormPerms([])}
                    className="text-xs text-gray-400 hover:text-red-500 font-normal flex items-center gap-1"
                  >
                    <X size={12} /> Clear all
                  </button>
                )}
              </h4>
              <PermissionSelector
                selected={formPerms}
                onChange={setFormPerms}
                disabled={false}
              />
              <ErrMsg field="permissions" />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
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
                {saving
                  ? "Saving..."
                  : editRole
                  ? "Update Role"
                  : "Create Role"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="Role Details"
        size="md"
      >
        {detailLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
          </div>
        ) : (
          <RoleDetailView role={detailRole} />
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={!!deleteRole}
        onClose={() => setDeleteRole(null)}
        onConfirm={handleDelete}
        title="Delete Role"
        message={`Are you sure you want to delete "${deleteRole?.name}"? This action cannot be undone. Any users assigned this role may lose access.`}
        confirmText="Delete Role"
      />
    </div>
  );
}
