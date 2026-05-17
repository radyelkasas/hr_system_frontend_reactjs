import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { authAPI } from "../api/api";

const AuthContext = createContext(null);

// Route access per role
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hr_user"));
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("hr_token");
    if (token) {
      authAPI
        .me()
        .then((res) => {
          setUser(res.data);
          localStorage.setItem("hr_user", JSON.stringify(res.data));
        })
        .catch(() => {
          localStorage.removeItem("hr_token");
          localStorage.removeItem("hr_user");
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      // No token — redirect to login
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem("hr_token", res.data.token);
    localStorage.setItem("hr_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data);
    localStorage.setItem("hr_token", res.data.token);
    localStorage.setItem("hr_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("hr_token");
    localStorage.removeItem("hr_user");
    setUser(null);
  }, []);

  // Permission check: supports wildcards like *, employees.*, *.view
  const hasPermission = useCallback(
    (permission) => {
      if (!user?.permissions) return false;
      return user.permissions.some((p) => {
        if (p === "*") return true;
        if (p === permission) return true;
        const [pMod, pAct] = p.split(".");
        const [rMod, rAct] = permission.split(".");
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
        register,
        logout,
        hasPermission,
        canAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { ROLE_ROUTES };
export const useAuth = () => useContext(AuthContext);
