import { useState } from "react";
import { Settings2, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

export default function Login() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, loginPending, loginError } = useAuth();
  const [, navigate] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    login(password);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: "#0a0f1e" }}
    >
      {/* Logo */}
      <div className="flex flex-col items-center mb-8">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
        >
          <Settings2 className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-1">
          <span className="text-white">IPTV</span>
          <span style={{ color: "#1a6cf5" }}>Manager</span>
        </h1>
        <p className="text-sm" style={{ color: "hsl(215 20% 55%)" }}>
          Accedi per gestire le tue playlist
        </p>
      </div>

      {/* Login card */}
      <div
        className="w-full max-w-sm rounded-2xl border p-6"
        style={{
          background: "hsl(222 55% 11%)",
          borderColor: "hsl(220 25% 18%)",
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-4">
            <Lock className="w-4 h-4" />
            Inserisci la password
          </div>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 pr-12 rounded-xl text-sm text-white placeholder-gray-500 border outline-none focus:ring-2 transition-all"
              style={{
                background: "hsl(220 30% 14%)",
                borderColor: loginError ? "#ef4444" : "hsl(220 25% 22%)",
                boxShadow: loginError ? "0 0 0 2px rgba(239,68,68,0.2)" : undefined,
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "#1a6cf5";
                e.currentTarget.style.boxShadow = "0 0 0 2px rgba(26,108,245,0.2)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = loginError ? "#ef4444" : "hsl(220 25% 22%)";
                e.currentTarget.style.boxShadow = loginError ? "0 0 0 2px rgba(239,68,68,0.2)" : "none";
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {loginError && (
            <p className="text-red-400 text-xs">Password errata. Riprova.</p>
          )}

          <button
            type="submit"
            disabled={loginPending || !password}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)",
              boxShadow: "0 4px 15px rgba(26,108,245,0.3)",
            }}
          >
            <Lock className="w-4 h-4" />
            {loginPending ? "Accesso..." : "Accedi"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-xs" style={{ color: "hsl(215 20% 40%)" }}>
        La password è configurata nelle variabili d'ambiente del server.
      </p>
    </div>
  );
}
