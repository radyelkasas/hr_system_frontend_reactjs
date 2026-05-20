import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { authAPI } from "../api/api";
import { getRefreshToken, clearTokens } from "../api/axios";

const AuthContext = createContext(null);

// ─── Default permissions per system role ────────────────────────────────────
// Format: "module:action"  — matches backend permission strings exactly.
// Wildcards: "*" = full access, "module:*" = all actions on module
const ROLE_PERMISSIONS = {
  super_admin: ["*"],
  hr_admin: [
    "employee:*",
    "department:*",
    "attendance:*",
    "absence:*",
    "leave:*",
    "payroll:*",
    "performance:*",
    "request:*",
    "notification:*",
    "report:*",
    "dashboard:*",
    "user:read",
    "auth:read",
  ],
  hr_manager: [
    "employee:read",
    "employee:create",
    "employee:update",
    "department:read",
    "attendance:read",
    "attendance:create",
    "absence:read",
    "leave:read",
    "leave:create",
    "leave:approve",
    "performance:read",
    "performance:create",
    "performance:update",
    "request:read",
    "request:approve",
    "notification:read",
    "report:read",
    "dashboard:read",
  ],
  dept_manager: [
    "employee:read",
    "attendance:read",
    "attendance:create",
    "absence:read",
    "leave:read",
    "leave:approve",
    "performance:read",
    "performance:update",
    "request:read",
    "request:approve",
    "notification:read",
    "dashboard:read",
  ],
  employee: [
    "attendance:read",
    "attendance:create",
    "leave:read",
    "leave:create",
    "performance:read",
    "notification:read",
    "dashboard:read",
  ],
  finance: [
    "payroll:read",
    "payroll:create",
    "payroll:manage",
    "payroll:export",
    "report:read",
    "report:export",
    "notification:read",
    "dashboard:read",
  ],
  viewer: [
    "employee:read",
    "department:read",
    "attendance:read",
    "absence:read",
    "leave:read",
    "payroll:read",
    "performance:read",
    "report:read",
    "dashboard:read",
    "notification:read",
  ],
};

// ─── Route access per role ──────────────────────────────────────────────────
const ROLE_ROUTES = {
  super_admin: [
    "/",
    "/employees",
    "/attendance",
    "/performance",
    "/payroll",
    "/leaves",
    "/departments",
    "/forms",
    "/roles",
    "/reports",
    "/settings",
  ],
  hr_admin: [
    "/",
    "/employees",
    "/attendance",
    "/performance",
    "/payroll",
    "/leaves",
    "/departments",
    "/forms",
    "/roles",
    "/reports",
  ],
  hr_manager: [
    "/",
    "/employees",
    "/attendance",
    "/performance",
    "/leaves",
    "/reports",
  ],
  dept_manager: ["/", "/employees", "/attendance", "/performance", "/leaves"],
  finance: ["/", "/payroll", "/reports"],
  employee: ["/", "/attendance", "/leaves", "/performance"],
  viewer: [
    "/",
    "/employees",
    "/attendance",
    "/performance",
    "/payroll",
    "/leaves",
    "/departments",
    "/reports",
  ],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
function getPermissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || [];
}

/** Attach default permissions to the user object based on their role */
function enrichUserPermissions(user) {
  if (!user) return null;
  // If the backend already provides permissions, use those; otherwise fall back to defaults
  const permissions =
    user.permissions && user.permissions.length > 0
      ? user.permissions
      : getPermissionsForRole(user.role);
  return { ...user, permissions };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("hr_user"));
      return enrichUserPermissions(stored);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const setEnrichedUser = useCallback((u) => {
    const enriched = enrichUserPermissions(u);
    setUser(enriched);
    if (enriched) {
      localStorage.setItem("hr_user", JSON.stringify(enriched));
    }
  }, []);

  // On mount: restore session via refresh token → fetch profile
  useEffect(() => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      authAPI
        .refreshToken()
        .then(() => authAPI.me())
        .then((res) => {
          setEnrichedUser(res.data);
        })
        .catch(() => {
          clearTokens();
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [setEnrichedUser]);

  const login = useCallback(
    async (email, password) => {
      const res = await authAPI.login({ email, password });
      setEnrichedUser(res.data.user);
      return res.data.user;
    },
    [setEnrichedUser],
  );

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore errors — clear local state regardless
    }
    clearTokens();
    setUser(null);
  }, []);

  // ─── Permission check ──────────────────────────────────────────────────
  // Supports: "module:action" exact match, "*" full access, "module:*" wildcard
  // The separator is ":" to match the backend format.
  const hasPermission = useCallback(
    (permission) => {
      if (!user?.permissions || user.permissions.length === 0) return false;
      return user.permissions.some((p) => {
        if (p === "*") return true;
        if (p === permission) return true;
        const sep = p.includes(":") ? ":" : ".";
        const [pMod, pAct] = p.split(sep);
        const reqSep = permission.includes(":") ? ":" : ".";
        const [rMod, rAct] = permission.split(reqSep);
        if (pAct === "*" && pMod === rMod) return true;
        if (pMod === "*" && pAct === rAct) return true;
        return false;
      });
    },
    [user],
  );

  // Route access check
  const canAccess = useCallback(
    (route) => {
      if (!user) return false;
      const routes = ROLE_ROUTES[user.role] || [];
      return routes.some(
        (r) => route === r || (r !== "/" && route.startsWith(r + "/")),
      );
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        hasPermission,
        canAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { ROLE_ROUTES, ROLE_PERMISSIONS };
export const useAuth = () => useContext(AuthContext);
