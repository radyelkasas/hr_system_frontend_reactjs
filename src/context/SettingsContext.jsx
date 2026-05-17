import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

const SettingsContext = createContext(null);

const THEME_COLORS = {
  purple: {
    primary: "#7c3aed",
    hover: "#6d28d9",
    light: "#f5f3ff",
    ring: "#ddd6fe",
    gradient: "from-purple-600 to-indigo-600",
    bg50: "bg-purple-50",
    bg100: "bg-purple-100",
    bg700: "bg-purple-700",
    text600: "text-purple-600",
    text700: "text-purple-700",
    border200: "border-purple-200",
  },
  blue: {
    primary: "#2563eb",
    hover: "#1d4ed8",
    light: "#eff6ff",
    ring: "#bfdbfe",
    gradient: "from-blue-600 to-cyan-600",
    bg50: "bg-blue-50",
    bg100: "bg-blue-100",
    bg700: "bg-blue-700",
    text600: "text-blue-600",
    text700: "text-blue-700",
    border200: "border-blue-200",
  },
  green: {
    primary: "#16a34a",
    hover: "#15803d",
    light: "#f0fdf4",
    ring: "#bbf7d0",
    gradient: "from-green-600 to-emerald-600",
    bg50: "bg-green-50",
    bg100: "bg-green-100",
    bg700: "bg-green-700",
    text600: "text-green-600",
    text700: "text-green-700",
    border200: "border-green-200",
  },
  indigo: {
    primary: "#4f46e5",
    hover: "#4338ca",
    light: "#eef2ff",
    ring: "#c7d2fe",
    gradient: "from-indigo-600 to-violet-600",
    bg50: "bg-indigo-50",
    bg100: "bg-indigo-100",
    bg700: "bg-indigo-700",
    text600: "text-indigo-600",
    text700: "text-indigo-700",
    border200: "border-indigo-200",
  },
  rose: {
    primary: "#e11d48",
    hover: "#be123c",
    light: "#fff1f2",
    ring: "#fecdd3",
    gradient: "from-rose-600 to-pink-600",
    bg50: "bg-rose-50",
    bg100: "bg-rose-100",
    bg700: "bg-rose-700",
    text600: "text-rose-600",
    text700: "text-rose-700",
    border200: "border-rose-200",
  },
  amber: {
    primary: "#d97706",
    hover: "#b45309",
    light: "#fffbeb",
    ring: "#fde68a",
    gradient: "from-amber-600 to-orange-600",
    bg50: "bg-amber-50",
    bg100: "bg-amber-100",
    bg700: "bg-amber-700",
    text600: "text-amber-600",
    text700: "text-amber-700",
    border200: "border-amber-200",
  },
  teal: {
    primary: "#0d9488",
    hover: "#0f766e",
    light: "#f0fdfa",
    ring: "#99f6e4",
    gradient: "from-teal-600 to-cyan-600",
    bg50: "bg-teal-50",
    bg100: "bg-teal-100",
    bg700: "bg-teal-700",
    text600: "text-teal-600",
    text700: "text-teal-700",
    border200: "border-teal-200",
  },
};

const DEFAULT_SETTINGS = {
  companyName: "Neurix Technologies",
  theme: "purple",
  darkMode: false,
  language: "en",
  compactMode: false,
  fontSize: "medium",
  sidebarStyle: "default",
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem("hr_settings");
      return stored
        ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }
        : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const theme = THEME_COLORS[settings.theme] || THEME_COLORS.purple;

  // Apply CSS custom properties for the selected theme
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-primary", theme.primary);
    root.style.setProperty("--color-primary-hover", theme.hover);
    root.style.setProperty("--color-primary-light", theme.light);
    root.style.setProperty("--color-primary-ring", theme.ring);

    if (settings.darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    if (settings.compactMode) {
      root.classList.add("compact");
    } else {
      root.classList.remove("compact");
    }

    root.setAttribute("data-font-size", settings.fontSize);
  }, [theme, settings.darkMode, settings.compactMode, settings.fontSize]);

  const updateSettings = useCallback((updates) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem("hr_settings", JSON.stringify(next));
      // Also update the hr_settings store used by settingsAPI
      try {
        const apiSettings = JSON.parse(
          localStorage.getItem("hr_settings") || "{}",
        );
        localStorage.setItem(
          "hr_settings",
          JSON.stringify({ ...apiSettings, ...next }),
        );
      } catch {}
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem("hr_settings", JSON.stringify(DEFAULT_SETTINGS));
  }, []);

  return (
    <SettingsContext.Provider
      value={{ settings, theme, updateSettings, resetSettings, THEME_COLORS }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be inside SettingsProvider");
  return ctx;
}

export { THEME_COLORS };
export default SettingsContext;
