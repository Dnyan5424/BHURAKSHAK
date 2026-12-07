import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Button, FormField } from "../ui";
import {
  IconCitizen,
  IconShieldCheck,
  IconConsole,
  IconPulse,
} from "../icons";

interface DemoAccount {
  role: "Citizen" | "Officer" | "Admin";
  email: string;
  password: string;
  desc: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "Citizen",
    email: "citizen@demo.com",
    password: "Citizen@123",
    desc: "Report & Track",
  },
  {
    role: "Officer",
    email: "officer@demo.com",
    password: "Officer@123",
    desc: "Verify & Sign-off",
  },
  {
    role: "Admin",
    email: "admin@demo.com",
    password: "Admin@123",
    desc: "Satellite & Cadastre",
  },
];

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("officer@demo.com");
  const [password, setPassword] = useState("Officer@123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e: any) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await api.post("/api/auth/register", { name, mobile, email, password });
      }
      const res = await api.post("/api/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);

      if (res.data.role === "admin") navigate("/admin");
      else if (res.data.role === "officer") navigate("/officer");
      else navigate("/report");
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Authentication failed. Please verify credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectDemoUser = (user: DemoAccount) => {
    setIsRegister(false);
    setEmail(user.email);
    setPassword(user.password);
    setError("");
  };

  const renderRoleIcon = (roleName: DemoAccount["role"]) => {
    switch (roleName) {
      case "Citizen":
        return <IconCitizen size={19} />;
      case "Officer":
        return <IconShieldCheck size={19} />;
      case "Admin":
        return <IconConsole size={19} />;
    }
  };

  return (
    <main className="page-enter relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl items-center justify-center overflow-hidden px-4 py-8 sm:px-6 sm:py-12">
      {/* Restrained background details */}
      <div aria-hidden="true" className="pointer-events-none absolute right-[-7rem] top-8 h-80 w-80 rounded-full border border-[#E1E6DD]" />
      <div aria-hidden="true" className="pointer-events-none absolute right-[-3rem] top-24 h-64 w-64 rounded-full border border-[#E1E6DD]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[#D8DFD3] bg-white shadow-[0_18px_55px_rgba(29,42,32,0.08)] lg:grid-cols-[0.9fr_1.1fr]">
        {/* Institutional identity panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#1D2A20] p-7 text-white sm:p-9 lg:min-h-[660px] lg:p-11">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-12 h-56 w-56 rounded-full border border-white/10" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 border-b border-white/20 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10">
                <IconShieldCheck size={21} />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.12em]">BHURAKSHAK</p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-[#C4D0BE]">Environmental Monitoring System</p>
              </div>
            </div>

            <p className="mt-12 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C4D0BE]">
              Cadastral Security Portal
            </p>
            <h1 className="mt-4 font-['Oswald',sans-serif] text-4xl font-semibold uppercase leading-[1.05] tracking-wide sm:text-5xl">
              {isRegister ? "Create your account" : "Secure access to the workspace"}
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#D2D9CF] sm:text-base">
              {isRegister
                ? "Register an account to access reporting and environmental case services."
                : "A unified platform for environmental observations, field verification and administrative monitoring."}
            </p>
          </div>

          <div className="relative mt-12 border-t border-white/20 pt-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D2D9CF]">
              <IconPulse size={16} />
              <span>Geospatial intelligence · Verified field records</span>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-[#AEBBA9]">
              Access is based on your registered account and assigned role. Protect your credentials and sign out after each session.
            </p>
          </div>
        </section>

        {/* Authentication panel */}
        <section className="p-6 sm:p-9 lg:p-11">
          <div className="mb-7 border-b border-[#E1E6DD] pb-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#71816B]">
              {isRegister ? "Account registration" : "Authentication"}
            </p>
            <h2 className="mt-2 font-['Oswald',sans-serif] text-3xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-4xl">
              {isRegister ? "New portal account" : "Sign in"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#697568] sm:text-base">
              {isRegister
                ? "Enter your details to register a portal account."
                : "Use your registered credentials to continue."}
            </p>
          </div>

          {/* Demo role selector */}
          {!isRegister && (
            <div className="mb-7">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#526B4E]">Demonstration access</p>
                <span className="text-xs text-[#849080]">3 sample roles</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((u) => {
                  const isSelected = email === u.email;
                  return (
                    <button
                      key={u.role}
                      type="button"
                      onClick={() => selectDemoUser(u)}
                      className={`flex min-h-[104px] flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition-colors ${
                        isSelected
                          ? "border-[#526B4E] bg-[#EEF3EA] text-[#263B2A] ring-1 ring-[#526B4E]/20"
                          : "border-[#DCE3D8] bg-[#FAFBF8] text-[#536050] hover:border-[#9AAA8F] hover:bg-[#F3F6F0]"
                      }`}
                    >
                      <span className={`mb-2 flex h-9 w-9 items-center justify-center rounded-lg ${
                        isSelected ? "bg-[#526B4E] text-white" : "border border-[#DCE3D8] bg-white text-[#687765]"
                      }`}>
                        {renderRoleIcon(u.role)}
                      </span>
                      <span className="text-sm font-bold">{u.role}</span>
                      <span className="mt-1 text-[11px] leading-4 text-[#788474]">{u.desc}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-5 text-[#7B8676]">
                Demonstration accounts are provided for evaluation purposes only.
              </p>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-5">
            {isRegister && (
              <>
                <FormField label="Full name">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full !min-h-[48px] text-base"
                  />
                </FormField>
                <FormField label="Mobile number (10 digits)">
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full !min-h-[48px] font-mono text-base"
                  />
                </FormField>
              </>
            )}

            <FormField label="Government / account email">
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@department.gov.in"
                className="w-full !min-h-[48px] text-base"
              />
            </FormField>

            <FormField label="Password">
              <input
                type="password"
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full !min-h-[48px] font-mono text-base"
              />
            </FormField>

            {error && (
              <div role="alert" className="rounded-lg border border-[#E6C5BE] border-l-4 border-l-[#A64B3F] bg-[#FFF7F5] px-4 py-3 text-sm leading-6 text-[#8C3F35]">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full !min-h-[50px] rounded-xl text-sm font-bold uppercase tracking-[0.08em]"
              disabled={loading}
            >
              {loading ? "Authenticating…" : isRegister ? "Create account" : "Enter secure workspace"}
            </Button>
          </form>

          <div className="mt-6 border-t border-[#E1E6DD] pt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="rounded-md px-2 py-2 text-sm font-semibold text-[#526B4E] underline-offset-4 hover:underline"
            >
              {isRegister
                ? "Already registered? Sign in"
                : "Need a new citizen / officer account? Register here"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
