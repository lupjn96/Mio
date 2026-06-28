import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetStatus, getGetStatusQueryKey,
  useGetListsSummary,
  useGetConnections,
  useGetLists, getGetListsQueryKey,
  useToggleStreams, useSetExpiry,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import {
  ToggleLeft, ToggleRight, Clock, Ban, ChevronRight,
  RefreshCw, Tv2, List, CheckCircle2, XCircle,
  Users, Wifi, WifiOff, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    connected: { cls: "bg-green-500/20 text-green-400 border-green-500/30", label: "Connesso" },
    disconnected: { cls: "bg-gray-500/20 text-gray-400 border-gray-500/30", label: "Disconnesso" },
    blocked: { cls: "bg-red-500/20 text-red-400 border-red-500/30", label: "Bloccato" },
  };
  const s = map[status] ?? map.disconnected;
  return (
    <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", s.cls)}>
      {s.label}
    </span>
  );
}

function PulsingDot({ color = "bg-green-400" }: { color?: string }) {
  return (
    <span className="relative flex h-2 w-2 flex-shrink-0">
      <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-60", color)} />
      <span className={cn("relative inline-flex rounded-full h-2 w-2", color)} />
    </span>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: status } = useGetStatus();
  const { data: summary } = useGetListsSummary();
  const { data: connections } = useGetConnections({ query: { refetchInterval: 5000 } });
  const { data: lists, dataUpdatedAt } = useGetLists({
    query: { refetchInterval: 10_000, queryKey: getGetListsQueryKey() },
  });

  const toggleMutation = useToggleStreams({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetStatusQueryKey() }) },
  });
  const expiryMutation = useSetExpiry({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetStatusQueryKey() }) },
  });

  const [expiryDate, setExpiryDate] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [showExpiry, setShowExpiry] = useState(false);

  const isOn = status?.toggle === "on";
  const activeLists = lists?.filter((l) => l.enabled) ?? [];
  const liveLists = lists?.filter((l) => (l.activeConnections ?? 0) > 0) ?? [];
  const totalLive = liveLists.reduce((acc, l) => acc + (l.activeConnections ?? 0), 0);
  const lastUpdated = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString("it-IT") : null;

  const handleSaveExpiry = () => {
    if (!expiryDate) return;
    const dt = expiryTime ? `${expiryDate}T${expiryTime}:00.000Z` : `${expiryDate}T23:59:00.000Z`;
    expiryMutation.mutate({ data: { expiresAt: dt } });
    setShowExpiry(false);
  };

  const cardStyle = { background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" };
  const inputStyle = { background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", colorScheme: "dark" as const };

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4 md:space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          {status?.blocked && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium">
              <Ban className="w-3.5 h-3.5" />
              BLOCCATI
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Canali Totali", value: summary?.totalChannels ?? 0, color: "#5b9dff", icon: Tv2 },
            { label: "Liste Attive", value: summary?.active ?? 0, color: "#34d399", icon: CheckCircle2 },
            { label: "Disattivate", value: summary?.disabled ?? 0, color: "#f87171", icon: XCircle },
            { label: "Totale Liste", value: summary?.total ?? 0, color: "#a78bfa", icon: List },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="rounded-xl border p-4 flex flex-col gap-1" style={cardStyle}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "hsl(215 20% 55%)" }}>{label}</span>
                <Icon className="w-4 h-4 opacity-50" style={{ color }} />
              </div>
              <span className="text-3xl font-bold" style={{ color }}>{value}</span>
            </div>
          ))}
        </div>

        {/* Live Connections Widget */}
        <div className="rounded-xl border overflow-hidden" style={cardStyle}>
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "hsl(220 25% 18%)" }}>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4" style={{ color: "#1a6cf5" }} />
              <h3 className="text-sm font-semibold text-white">Connessioni Live</h3>
              {totalLive > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(26,108,245,0.2)", color: "#5b9dff" }}>
                  {totalLive} {totalLive === 1 ? "utente" : "utenti"}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-xs" style={{ color: "hsl(215 20% 40%)" }}>
                  {lastUpdated}
                </span>
              )}
              <button
                onClick={() => queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() })}
                className="p-1 rounded text-gray-500 hover:text-white transition-all"
                title="Aggiorna ora"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs" style={{ color: "hsl(215 20% 40%)" }}>ogni 10s</span>
            </div>
          </div>

          {!lists || lists.length === 0 ? (
            <div className="text-center py-8" style={{ color: "hsl(215 20% 50%)" }}>
              <p className="text-sm">Nessuna lista disponibile</p>
            </div>
          ) : (
            <div>
              {/* Active connections */}
              {liveLists.length > 0 && (
                <div className="px-4 py-2 border-b" style={{ borderColor: "hsl(220 25% 14%)" }}>
                  <p className="text-xs font-medium uppercase tracking-wider mb-2" style={{ color: "hsl(215 20% 50%)" }}>
                    Streaming ora
                  </p>
                  <div className="space-y-1.5">
                    {liveLists.map((list) => {
                      const active = list.activeConnections ?? 0;
                      const max = list.maxConnections;
                      const atLimit = max ? active >= max : false;
                      const pct = max ? Math.min((active / max) * 100, 100) : null;
                      return (
                        <Link key={list.id} href={`/lists/${list.id}`}>
                          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-all cursor-pointer group">
                            <PulsingDot color={atLimit ? "bg-red-400" : "bg-green-400"} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm text-white font-medium truncate group-hover:text-blue-300 transition-colors">
                                  {list.name}
                                </span>
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  <Users className="w-3.5 h-3.5" style={{ color: atLimit ? "#f87171" : "#34d399" }} />
                                  <span className={cn("text-sm font-bold", atLimit ? "text-red-400" : "text-green-400")}>
                                    {active}
                                    {max ? `/${max}` : ""}
                                  </span>
                                </div>
                              </div>
                              {pct !== null && (
                                <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: "hsl(220 25% 18%)" }}>
                                  <div
                                    className="h-full rounded-full transition-all duration-700"
                                    style={{
                                      width: `${pct}%`,
                                      background: atLimit
                                        ? "linear-gradient(90deg, #f87171, #ef4444)"
                                        : "linear-gradient(90deg, #34d399, #10b981)",
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* All lists compact grid */}
              <div className="px-4 py-3">
                {liveLists.length === 0 && (
                  <div className="flex items-center gap-2 mb-3 py-2">
                    <WifiOff className="w-4 h-4" style={{ color: "hsl(215 20% 40%)" }} />
                    <p className="text-sm" style={{ color: "hsl(215 20% 50%)" }}>Nessun utente connesso in questo momento</p>
                  </div>
                )}
                <p className="text-xs font-medium uppercase tracking-wider mb-2" style={{ color: "hsl(215 20% 45%)" }}>
                  Tutte le liste attive
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {activeLists.slice(0, 12).map((list) => {
                    const active = list.activeConnections ?? 0;
                    const max = list.maxConnections;
                    const isLive = active > 0;
                    const atLimit = max ? active >= max : false;
                    return (
                      <Link key={list.id} href={`/lists/${list.id}`}>
                        <div className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all cursor-pointer group",
                          isLive ? "hover:bg-white/5" : "hover:bg-white/3",
                        )}>
                          <div className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", isLive ? (atLimit ? "bg-red-400" : "bg-green-400") : "bg-gray-600")} />
                          <span className={cn("text-xs flex-1 truncate group-hover:text-white transition-colors", isLive ? "text-gray-200" : "text-gray-500")}>
                            {list.name}
                          </span>
                          {isLive ? (
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Wifi className="w-3 h-3" style={{ color: atLimit ? "#f87171" : "#34d399" }} />
                              <span className={cn("text-xs font-semibold", atLimit ? "text-red-400" : "text-green-400")}>
                                {active}{max ? `/${max}` : ""}
                              </span>
                            </div>
                          ) : max ? (
                            <span className="text-xs flex-shrink-0" style={{ color: "hsl(215 20% 40%)" }}>
                              0/{max}
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    );
                  })}
                </div>
                {activeLists.length > 12 && (
                  <Link href="/lists">
                    <p className="text-xs mt-2 text-center" style={{ color: "#1a6cf5" }}>
                      +{activeLists.length - 12} altre liste →
                    </p>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Stream Toggle + Expiry */}
          <div className="rounded-xl border p-4 md:p-5 space-y-4" style={cardStyle}>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider mb-2" style={{ color: "hsl(215 20% 55%)" }}>
                Stato flussi
              </p>
              <button
                onClick={() => toggleMutation.mutate({})}
                disabled={toggleMutation.isPending}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all active:scale-95",
                  isOn
                    ? "bg-green-500/15 border border-green-500/30 text-green-400 hover:bg-green-500/25"
                    : "bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25"
                )}
              >
                {isOn ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {isOn ? "Flussi ON — tocca per bloccare" : "Flussi OFF — tocca per attivare"}
              </button>
            </div>

            <div
              className="flex items-center justify-between px-3 py-2.5 rounded-lg border cursor-pointer hover:bg-white/3 transition-all"
              style={{ borderColor: "hsl(220 25% 22%)" }}
              onClick={() => setShowExpiry(!showExpiry)}
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" style={{ color: "#1a6cf5" }} />
                <div>
                  <p className="text-xs font-medium text-white">Scadenza flussi</p>
                  {status?.expiresAt ? (
                    <p className="text-xs text-amber-400">{new Date(status.expiresAt).toLocaleString("it-IT")}</p>
                  ) : (
                    <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>Nessuna scadenza</p>
                  )}
                </div>
              </div>
              <ChevronRight className={cn("w-4 h-4 text-gray-500 transition-transform", showExpiry && "rotate-90")} />
            </div>

            {showExpiry && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-xs text-gray-400 mb-1 block">Data</label>
                    <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm text-white border outline-none"
                      style={{ ...inputStyle, fontSize: "16px" }} />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-gray-400 mb-1 block">Ora</label>
                    <input type="time" value={expiryTime} onChange={(e) => setExpiryTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm text-white border outline-none"
                      style={{ ...inputStyle, fontSize: "16px" }} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSaveExpiry} disabled={!expiryDate || expiryMutation.isPending}
                    className="flex-1 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                    style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}>
                    Salva scadenza
                  </button>
                  {status?.expiresAt && (
                    <button onClick={() => { expiryMutation.mutate({ data: { expiresAt: null } }); setShowExpiry(false); }}
                      className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10">
                      Rimuovi
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Streaming Log */}
          <div className="rounded-xl border p-4 md:p-5" style={cardStyle}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Log Streaming</h3>
                <span className="text-xs px-2 py-0.5 rounded-full hidden sm:inline" style={{ background: "rgba(26,108,245,0.15)", color: "#5b9dff" }}>
                  ogni 5s
                </span>
              </div>
              <RefreshCw className="w-4 h-4" style={{ color: "hsl(215 20% 40%)", animation: "spin 5s linear infinite" }} />
            </div>
            {!connections || connections.length === 0 ? (
              <p className="text-sm py-4 text-center" style={{ color: "hsl(215 20% 50%)" }}>
                Nessuna connessione recente
              </p>
            ) : (
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {connections.slice(0, 15).map((conn) => (
                  <div key={conn.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs" style={{ borderBottom: "1px solid hsl(220 25% 14%)" }}>
                    <StatusBadge status={conn.status} />
                    <span className="text-gray-400 flex-1 truncate">{conn.listName ?? "principale"}</span>
                    <span className="text-gray-500 flex-shrink-0">{new Date(conn.connectedAt).toLocaleTimeString("it-IT")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
