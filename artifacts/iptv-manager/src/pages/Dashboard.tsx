import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetStatus, getGetStatusQueryKey,
  useGetListsSummary, getGetListsSummaryQueryKey,
  useGetConnections, getGetConnectionsQueryKey,
  useGetLists, getGetListsQueryKey,
  useToggleStreams, useSetExpiry,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { Tv2, List, ToggleLeft, ToggleRight, Clock, Wifi, WifiOff, Ban, ChevronRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    connected: "bg-green-500/20 text-green-400 border-green-500/30",
    disconnected: "bg-gray-500/20 text-gray-400 border-gray-500/30",
    blocked: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  const labels: Record<string, string> = {
    connected: "Connesso",
    disconnected: "Disconnesso",
    blocked: "Bloccato",
  };
  return (
    <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", styles[status] ?? styles.disconnected)}>
      {labels[status] ?? status}
    </span>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border p-5 flex flex-col gap-1" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
      <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "hsl(215 20% 55%)" }}>{label}</span>
      <span className="text-3xl font-bold" style={{ color }}>{value}</span>
    </div>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: status } = useGetStatus();
  const { data: summary } = useGetListsSummary();
  const { data: connections } = useGetConnections({
    query: {
      queryKey: getGetConnectionsQueryKey(),
      refetchInterval: 3000,
    },
  });
  const { data: lists } = useGetLists();

  const toggleMutation = useToggleStreams({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStatusQueryKey() });
      },
    },
  });
  const expiryMutation = useSetExpiry({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStatusQueryKey() });
      },
    },
  });

  const [expiryDate, setExpiryDate] = useState("");
  const [expiryTime, setExpiryTime] = useState("");

  const isOn = status?.toggle === "on";
  const isBlocked = status?.blocked ?? false;

  const activeLists = lists?.filter((l) => l.enabled) ?? [];

  const handleSaveExpiry = () => {
    if (!expiryDate) return;
    const dt = expiryTime ? `${expiryDate}T${expiryTime}:00.000Z` : `${expiryDate}T23:59:00.000Z`;
    expiryMutation.mutate({ data: { expiresAt: dt } });
  };

  const handleRemoveExpiry = () => {
    expiryMutation.mutate({ data: { expiresAt: null } });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          {isBlocked && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-sm font-medium">
              <Ban className="w-4 h-4" />
              Flussi BLOCCATI
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Canali Totali" value={summary?.totalChannels ?? 0} color="#5b9dff" />
          <StatCard label="Liste Attive" value={summary?.active ?? 0} color="#34d399" />
          <StatCard label="Liste Disattivate" value={summary?.disabled ?? 0} color="#f87171" />
          <StatCard label="Totale Liste" value={summary?.total ?? 0} color="#a78bfa" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stream Control */}
          <div className="rounded-xl border p-5 space-y-5" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
            {/* Toggle */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">
                {isOn ? "Flussi ATTIVI" : "Flussi BLOCCATI"}
              </h3>
              <button
                onClick={() => toggleMutation.mutate({})}
                disabled={toggleMutation.isPending}
                className={cn(
                  "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all",
                  isOn
                    ? "bg-green-500/15 border border-green-500/30 text-green-400 hover:bg-green-500/25"
                    : "bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25"
                )}
              >
                {isOn ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {isOn ? "Flussi ON — Clicca per disattivare" : "Flussi OFF — Clicca per attivare"}
              </button>
            </div>

            {/* Expiry */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4" style={{ color: "#1a6cf5" }} />
                <h3 className="text-sm font-semibold text-white">Scadenza Flussi</h3>
              </div>
              {status?.expiresAt ? (
                <div className="mb-3 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm">
                  Scade il: {new Date(status.expiresAt).toLocaleString("it-IT")}
                </div>
              ) : (
                <div className="mb-3 text-xs" style={{ color: "hsl(215 20% 50%)" }}>
                  Nessuna scadenza — sempre attivo
                </div>
              )}
              <div className="flex gap-2 mb-3">
                <div className="flex-1">
                  <label className="text-xs text-gray-400 mb-1 block">Data</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white border outline-none"
                    style={{ background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", colorScheme: "dark" }}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-400 mb-1 block">Ora</label>
                  <input
                    type="time"
                    value={expiryTime}
                    onChange={(e) => setExpiryTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white border outline-none"
                    style={{ background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", colorScheme: "dark" }}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveExpiry}
                  disabled={!expiryDate || expiryMutation.isPending}
                  className="flex-1 py-2 rounded-lg text-sm font-medium text-white transition-all disabled:opacity-40"
                  style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
                >
                  Salva scadenza
                </button>
                {status?.expiresAt && (
                  <button
                    onClick={handleRemoveExpiry}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-all"
                  >
                    Rimuovi
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Active Lists */}
          <div className="rounded-xl border p-5" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Le Tue Liste Attive</h3>
              <Link href="/lists">
                <span className="text-xs font-medium flex items-center gap-1 transition-colors hover:opacity-80" style={{ color: "#1a6cf5" }}>
                  Vai alle Liste <ChevronRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
            {activeLists.length === 0 ? (
              <p className="text-sm py-4 text-center" style={{ color: "hsl(215 20% 50%)" }}>
                Nessuna lista attiva
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activeLists.slice(0, 8).map((list) => (
                  <Link key={list.id} href={`/lists/${list.id}`}>
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/5 cursor-pointer transition-all group">
                      <div className="flex items-center gap-2.5">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span className="text-sm text-gray-200 group-hover:text-white">{list.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs" style={{ color: "hsl(215 20% 50%)" }}>
                        <span>{list.channelCount} canali</span>
                        <span className="text-xs" style={{ color: "#1a6cf5" }}>Gestisci →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Streaming Log */}
        <div className="rounded-xl border p-5" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white">Log Streaming</h3>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(26,108,245,0.15)", color: "#5b9dff" }}>
                aggiornato ogni 3s
              </span>
            </div>
            <RefreshCw className="w-4 h-4 animate-spin" style={{ color: "hsl(215 20% 40%)", animationDuration: "3s" }} />
          </div>
          {!connections || connections.length === 0 ? (
            <p className="text-sm py-4 text-center" style={{ color: "hsl(215 20% 50%)" }}>
              Nessuna connessione recente
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid hsl(220 25% 18%)" }}>
                    {["IP", "Lista", "Stato", "Connesso", "Disconnesso"].map((h) => (
                      <th key={h} className="text-left pb-2 pr-4 text-xs font-medium" style={{ color: "hsl(215 20% 50%)" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {connections.slice(0, 20).map((conn) => (
                    <tr key={conn.id} style={{ borderBottom: "1px solid hsl(220 25% 14%)" }}>
                      <td className="py-2 pr-4 text-gray-300 font-mono text-xs">{conn.ip}</td>
                      <td className="py-2 pr-4 text-gray-400">{conn.listName ?? "—"}</td>
                      <td className="py-2 pr-4"><StatusBadge status={conn.status} /></td>
                      <td className="py-2 pr-4 text-gray-400 text-xs">{new Date(conn.connectedAt).toLocaleString("it-IT")}</td>
                      <td className="py-2 text-gray-500 text-xs">{conn.disconnectedAt ? new Date(conn.disconnectedAt).toLocaleString("it-IT") : "—"}</td>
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
