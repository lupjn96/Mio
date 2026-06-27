import { Link, useLocation } from "wouter";
import { LayoutDashboard, List, Film, LogOut, Settings2, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/playlist", label: "Playlist", icon: Settings2 },
  { href: "/lists", label: "Liste", icon: List },
  { href: "/vod", label: "VOD", icon: Film },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    location === href || location.startsWith(href + "/");

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#0a0f1e" }}>
      {/* ── Desktop Sidebar ── */}
      <aside
        className="hidden md:flex w-56 flex-shrink-0 flex-col border-r"
        style={{ background: "hsl(222 60% 7%)", borderColor: "hsl(220 25% 14%)" }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: "hsl(220 25% 14%)" }}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
          >
            <Settings2 className="w-5 h-5 text-white" />
          </div>
          <span className="text-base font-bold tracking-tight">
            <span className="text-white">IPTV</span>
            <span style={{ color: "#1a6cf5" }}>Manager</span>
          </span>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-all duration-150",
                    active ? "text-white" : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                  )}
                  style={active ? { background: "rgba(26,108,245,0.15)", color: "#5b9dff" } : {}}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={active ? { color: "#1a6cf5" } : {}} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t" style={{ borderColor: "hsl(220 25% 14%)" }}>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Esci
          </button>
        </div>
      </aside>

      {/* ── Mobile: top bar + slide-in menu ── */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 h-14 border-b"
        style={{ background: "hsl(222 60% 7%)", borderColor: "hsl(220 25% 14%)" }}>
        <span className="text-base font-bold">
          <span className="text-white">IPTV</span>
          <span style={{ color: "#1a6cf5" }}>Manager</span>
        </span>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <div
            className="relative w-64 flex flex-col h-full border-r"
            style={{ background: "hsl(222 60% 7%)", borderColor: "hsl(220 25% 14%)" }}
          >
            <div className="flex items-center justify-between px-5 py-5 border-b" style={{ borderColor: "hsl(220 25% 14%)" }}>
              <span className="text-base font-bold">
                <span className="text-white">IPTV</span>
                <span style={{ color: "#1a6cf5" }}>Manager</span>
              </span>
              <button onClick={() => setMobileMenuOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-1">
              {navItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium cursor-pointer transition-all",
                        active ? "text-white" : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                      )}
                      style={active ? { background: "rgba(26,108,245,0.15)", color: "#5b9dff" } : {}}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" style={active ? { color: "#1a6cf5" } : {}} />
                      {item.label}
                    </div>
                  </Link>
                );
              })}
            </nav>
            <div className="px-3 py-4 border-t" style={{ borderColor: "hsl(220 25% 14%)" }}>
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
              >
                <LogOut className="w-5 h-5" />
                Esci
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <main className="flex-1 overflow-y-auto md:ml-0">
        {/* Spacer for mobile top bar */}
        <div className="md:hidden h-14" />
        {children}
        {/* Spacer for mobile bottom nav */}
        <div className="md:hidden h-20" />
      </main>

      {/* ── Mobile Bottom Navigation ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center border-t"
        style={{ background: "hsl(222 60% 7%)", borderColor: "hsl(220 25% 14%)" }}
      >
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="flex-1">
              <div
                className={cn(
                  "flex flex-col items-center justify-center py-3 gap-1 cursor-pointer transition-all",
                  active ? "" : "text-gray-500"
                )}
                style={active ? { color: "#1a6cf5" } : {}}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
