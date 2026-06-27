import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetStatus, getGetStatusQueryKey,
  useGetListsSummary,
  useGetConnections, getGetConnectionsQueryKey,
  useGetLists,
  useToggleStreams, useSetExpiry,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { ToggleLeft, ToggleRight, Clock, Ban, ChevronRight, RefreshCw, Tv2, List, CheckCircle2, XCircle } from "lucide-react";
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

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: status } = useGetStatus();
  const { data: summary } = useGetListsSummary();
  const { data: connections } = useGetConnections({
    query: { refetchInterval: 3000 },
  });
  const { data: lists } = useGetLists();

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

  const handleSaveExpiry = () => {
    if (!expiryDate) return;
    const dt = expiryTime ? `${expiryDate}T${expiryTime}:00.000Z` : `${expiryDate}T23:59:00.000Z`;
    expiryMutation.mutate({ data: { expiresAt: dt } });
    setShowExpiry(false);
  };

  const cardStyle = {
    background: "hsl(222 55% 11%)",
    borderColor: "hsl(220 25% 18%)",
  };
  const inputStyle = {
    background: "hsl(220 30% 14%)",
    borderColor: "hsl(220 25% 22%)",
    colorScheme: "dark" as const,
  };

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4 md:space-y-6">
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

        {/* Stats — 2×2 on mobile, 4 columns on desktop */}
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Stream Toggle + Expiry */}
          <div className="rounded-xl border p-4 md:p-5 space-y-4" style={cardStyle}>
            {/* Toggle */}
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

            {/* Expiry summary */}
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
                  <button
                    onClick={handleSaveExpiry}
                    disabled={!expiryDate || expiryMutation.isPending}
                    className="flex-1 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                    style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
                  >
                    Salva scadenza
                  </button>
                  {status?.expiresAt && (
                    <button
                      onClick={() => { expiryMutation.mutate({ data: { expiresAt: null } }); setShowExpiry(false); }}
                      className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10"
                    >
                      Rimuovi
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Active Lists */}
          <div className="rounded-xl border p-4 md:p-5" style={cardStyle}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Liste Attive</h3>
              <Link href="/lists">
                <span className="text-xs font-medium flex items-center gap-1" style={{ color: "#1a6cf5" }}>
                  Gestisci <ChevronRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
            {activeLists.length === 0 ? (
              <p className="text-sm py-4 text-center" style={{ color: "hsl(215 20% 50%)" }}>
                Nessuna lista attiva
              </p>
            ) : (
              <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                {activeLists.slice(0, 8).map((list) => (
                  <Link key={list.id} href={`/lists/${list.id}`}>
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/5 cursor-pointer transition-all group">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" />
                        <span className="text-sm text-gray-200 group-hover:text-white truncate">{list.name}</span>
                      </div>
                      <span className="text-xs ml-2 flex-shrink-0" style={{ color: "hsl(215 20% 50%)" }}>
                        {list.channelCount} ch
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Streaming Log */}
        <div className="rounded-xl border p-4 md:p-5" style={cardStyle}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white">Log Streaming</h3>
              <span className="text-xs px-2 py-0.5 rounded-full hidden sm:inline" style={{ background: "rgba(26,108,245,0.15)", color: "#5b9dff" }}>
                ogni 3s
              </span>
            </div>
            <RefreshCw className="w-4 h-4" style={{ color: "hsl(215 20% 40%)", animation: "spin 3s linear infinite" }} />
          </div>
          {!connections || connections.length === 0 ? (
            <p className="text-sm py-4 text-center" style={{ color: "hsl(215 20% 50%)" }}>
              Nessuna connessione recente
            </p>
          ) : (
            <div className="overflow-x-auto -mx-4 md:mx-0 px-4 md:px-0">
              <table className="w-full text-sm min-w-[500px]">
                <thead>
                  <tr style={{ borderBottom: "1px solid hsl(220 25% 18%)" }}>
                    {["IP", "Lista", "Stato", "Connesso"].map((h) => (
                      <th key={h} className="text-left pb-2 pr-4 text-xs font-medium" style={{ color: "hsl(215 20% 50%)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {connections.slice(0, 20).map((conn) => (
                    <tr key={conn.id} style={{ borderBottom: "1px solid hsl(220 25% 14%)" }}>
                      <td className="py-2 pr-4 text-gray-300 font-mono text-xs">{conn.ip}</td>
                      <td className="py-2 pr-4 text-gray-400 text-xs truncate max-w-24">{conn.listName ?? "—"}</td>
                      <td className="py-2 pr-4"><StatusBadge status={conn.status} /></td>
                      <td className="py-2 text-gray-400 text-xs">{new Date(conn.connectedAt).toLocaleString("it-IT")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
