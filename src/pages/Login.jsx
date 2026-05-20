import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Loader2,
  Building2,
  AlertCircle,
  Shield,
  Users,
  UserCheck,
  Briefcase,
  DollarSign,
  User,
  Search,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

// ─── Particle Network Canvas ─────────────────────────────────────────────────
function ParticleNetwork() {
  const canvasRef = useRef(null);
  const mouse = useRef({ x: -1000, y: -1000 });
  const animationRef = useRef(null);
  const particlesRef = useRef([]);

  const initParticles = useCallback((width, height) => {
    const count = Math.floor((width * height) / 12000);
    return Array.from({ length: Math.min(count, 80) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.5 + 0.3,
    }));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width, height;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      particlesRef.current = initParticles(width, height);
    };

    resize();
    window.addEventListener("resize", resize);

    const handleMouse = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const handleLeave = () => {
      mouse.current = { x: -1000, y: -1000 };
    };

    canvas.parentElement.addEventListener("mousemove", handleMouse);
    canvas.parentElement.addEventListener("mouseleave", handleLeave);

    const CONNECTION_DIST = 120;
    const MOUSE_RADIUS = 150;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const particles = particlesRef.current;
      const mx = mouse.current.x;
      const my = mouse.current.y;

      // Update positions
      for (const p of particles) {
        // Mouse influence — gentle repulsion
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MOUSE_RADIUS && dist > 0) {
          const force = ((MOUSE_RADIUS - dist) / MOUSE_RADIUS) * 0.02;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }

        // Damping
        p.vx *= 0.99;
        p.vy *= 0.99;

        p.x += p.vx;
        p.y += p.vy;

        // Wrap edges
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
      }

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_DIST) {
            // Brighten connections near mouse
            const midX = (particles[i].x + particles[j].x) / 2;
            const midY = (particles[i].y + particles[j].y) / 2;
            const mouseDist = Math.sqrt((midX - mx) ** 2 + (midY - my) ** 2);
            const mouseInfluence = Math.max(0, 1 - mouseDist / MOUSE_RADIUS);
            const baseOpacity = (1 - dist / CONNECTION_DIST) * 0.15;
            const opacity = baseOpacity + mouseInfluence * 0.4;

            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(200, 180, 255, ${opacity})`;
            ctx.lineWidth = mouseInfluence > 0.2 ? 1.2 : 0.6;
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        const mouseDist = Math.sqrt((p.x - mx) ** 2 + (p.y - my) ** 2);
        const glow = Math.max(0, 1 - mouseDist / MOUSE_RADIUS);
        const r = p.radius + glow * 1.5;
        const opacity = p.opacity + glow * 0.5;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 200, 255, ${opacity})`;
        ctx.fill();

        // Glow halo near mouse
        if (glow > 0.3) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(167, 139, 250, ${glow * 0.2})`;
          ctx.fill();
        }
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    // Respect reduced motion
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!prefersReduced) {
      animationRef.current = requestAnimationFrame(draw);
    } else {
      // Draw one static frame
      draw();
      cancelAnimationFrame(animationRef.current);
    }

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener("resize", resize);
      canvas.parentElement?.removeEventListener("mousemove", handleMouse);
      canvas.parentElement?.removeEventListener("mouseleave", handleLeave);
    };
  }, [initParticles]);

  return <canvas ref={canvasRef} className="absolute inset-0" />;
}

// ─── Login Page ──────────────────────────────────────────────────────────────
export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoLoading, setDemoLoading] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const demoAccounts = [
    {
      email: "superadmin@hrsystem.com",
      role: "Super Admin",
      icon: Shield,
      color: "#7c3aed",
      desc: "Full system access",
    },
    {
      email: "hradmin@hrsystem.com",
      role: "HR Admin",
      icon: Users,
      color: "#ec4899",
      desc: "All HR operations",
    },
    {
      email: "hrmanager@hrsystem.com",
      role: "HR Manager",
      icon: UserCheck,
      color: "#6366f1",
      desc: "View & approve",
    },
    {
      email: "deptmanager@hrsystem.com",
      role: "Dept Manager",
      icon: Briefcase,
      color: "#2563eb",
      desc: "Department scope",
    },
    {
      email: "finance@hrsystem.com",
      role: "Finance",
      icon: DollarSign,
      color: "#16a34a",
      desc: "Payroll & reports",
    },
    {
      email: "employee@hrsystem.com",
      role: "Employee",
      icon: User,
      color: "#0891b2",
      desc: "Self-service only",
    },
    {
      email: "viewer@hrsystem.com",
      role: "Viewer",
      icon: Search,
      color: "#6b7280",
      desc: "Read-only access",
    },
  ];

  const handleDemoLogin = async (account) => {
    setDemoLoading(account.email);
    setError("");
    try {
      await login(account.email, "Admin@123456");
      toast.success(`Logged in as ${account.role}`);
      navigate("/");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setDemoLoading(null);
    }
  };

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login(form.email, form.password);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  // Stagger animation helper
  const stagger = (index) => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? "translateY(0)" : "translateY(12px)",
    transition: `opacity 0.5s cubic-bezier(0.16,1,0.3,1) ${index * 0.07}s, transform 0.5s cubic-bezier(0.16,1,0.3,1) ${index * 0.07}s`,
  });

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Particle Network */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0f0a1e] flex-col items-center justify-center p-12">
        {/* Subtle gradient underlayer */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-950/80 via-transparent to-indigo-950/60" />
        <ParticleNetwork />
        {/* Branding on top of canvas */}
        <div
          className="relative z-10 flex items-center gap-3"
          style={stagger(0)}
        >
          <div className="w-12 h-12 bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl flex items-center justify-center">
            <Building2 className="w-7 h-7 text-white" />
          </div>
          <div>
            <span className="text-white text-xl font-bold block">
              Neurix HR
            </span>
            <span className="text-purple-300/70 text-xs">
              Management System
            </span>
          </div>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div
            className="flex lg:hidden items-center justify-center gap-3 mb-8"
            style={stagger(0)}
          >
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <span className="text-gray-900 dark:text-white text-xl font-bold">
              Neurix HR System
            </span>
          </div>

          <div style={stagger(1)}>
            <div className="mb-8" style={stagger(2)}>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                Welcome back
              </h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Sign in to your account to continue
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/50 border border-red-100 dark:border-red-900/50 rounded-xl text-sm text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div style={stagger(3)}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-400 dark:text-gray-500 pointer-events-none" />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@company.com"
                    autoFocus
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-transparent bg-gray-50 hover:bg-white transition-colors placeholder-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 dark:hover:bg-gray-750 dark:focus:ring-gray-600"
                  />
                </div>
              </div>

              {/* Password */}
              <div style={stagger(4)}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs text-purple-600 hover:text-purple-700 font-medium"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-400 dark:text-gray-500 pointer-events-none" />
                  <input
                    type={show ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-transparent bg-gray-50 hover:bg-white transition-colors placeholder-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 dark:hover:bg-gray-750 dark:focus:ring-gray-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {show ? (
                      <EyeOff className="w-[18px] h-[18px]" />
                    ) : (
                      <Eye className="w-[18px] h-[18px]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div style={stagger(5)}>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all shadow-md shadow-purple-200 dark:shadow-purple-900/30 hover:shadow-lg hover:shadow-purple-300 dark:hover:shadow-purple-900/40 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm hover:scale-[1.01] active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
                    </>
                  ) : (
                    "Sign in"
                  )}
                </button>
              </div>
            </form>


            {/* Demo Quick Login */}
            <div
              className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800"
              style={stagger(7)}
            >
              <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2.5">
                Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {demoAccounts.map((account, i) => (
                  <button
                    key={account.email}
                    onClick={() => handleDemoLogin(account)}
                    disabled={demoLoading !== null}
                    title={`${account.email} — ${account.desc}`}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? "translateY(0)" : "translateY(8px)",
                      transition: `opacity 0.4s cubic-bezier(0.16,1,0.3,1) ${0.55 + i * 0.04}s, transform 0.4s cubic-bezier(0.16,1,0.3,1) ${0.55 + i * 0.04}s`,
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{
                        backgroundColor: `${account.color}20`,
                        color: account.color,
                      }}
                    >
                      {demoLoading === account.email ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <account.icon className="w-3 h-3" />
                      )}
                    </div>
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-300 truncate">
                      {account.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p
            className="text-center text-xs text-gray-400 dark:text-gray-600 mt-6"
            style={stagger(8)}
          >
            &copy; 2026 Neurix. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
