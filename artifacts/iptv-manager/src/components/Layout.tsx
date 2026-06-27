import { Link, useLocation } from "wouter";
import { LayoutDashboard, List, Tv2, Film, LogOut, Settings2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/playlist", label: "Playlist", icon: Settings2 },
  { href: "/lists", label: "Le Mie Liste", icon: List },
  { href: "/vod", label: "VOD", icon: Film },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#0a0f1e" }}>
      {/* Sidebar */}
      <aside
        className="w-56 flex-shrink-0 flex flex-col border-r"
        style={{
          background: "hsl(222 60% 7%)",
          borderColor: "hsl(220 25% 14%)",
        }}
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

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const active = location === item.href || location.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-all duration-150",
                    active
                      ? "text-white"
                      : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                  )}
                  style={active ? { background: "rgba(26,108,245,0.15)", color: "#5b9dff" } : {}}
                >
                  <Icon
                    className="w-4 h-4 flex-shrink-0"
                    style={active ? { color: "#1a6cf5" } : {}}
                  />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t" style={{ borderColor: "hsl(220 25% 14%)" }}>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all duration-150"
          >
            <LogOut className="w-4 h-4" />
            Esci
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
