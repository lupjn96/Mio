import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetList, getGetListQueryKey,
  useGetChannels, getGetChannelsQueryKey,
  useAddChannelsToList, useRemoveChannelFromList,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ArrowLeft, Play, Trash2, Plus, Search, Tv2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ListDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const { data: list, isLoading } = useGetList(id, {
    query: { enabled: !!id, queryKey: getGetListQueryKey(id) },
  });

  const [search, setSearch] = useState("");
  const [playingChannel, setPlayingChannel] = useState<{ url: string; name: string } | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [addGroup, setAddGroup] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const { data: allChannels } = useGetChannels(
    { search: addSearch || undefined, group: addGroup || undefined },
    { query: { queryKey: getGetChannelsQueryKey({ search: addSearch || undefined, group: addGroup || undefined }), enabled: showAddDialog } }
  );

  const addMutation = useAddChannelsToList({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetListQueryKey(id) }); setShowAddDialog(false); setSelectedIds(new Set()); } },
  });
  const removeMutation = useRemoveChannelFromList({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetListQueryKey(id) }) },
  });

  const filteredChannels = list?.channels.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const toggleSelect = (cid: number) => {
    setSelectedIds((prev) => { const n = new Set(prev); if (n.has(cid)) n.delete(cid); else n.add(cid); return n; });
  };

  const cardStyle = { background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" };
  const inputStyle = { background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", fontSize: "16px" };

  if (isLoading) return <Layout><div className="flex items-center justify-center h-64 text-gray-400">Caricamento...</div></Layout>;
  if (!list) return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-gray-400">Lista non trovata</p>
        <button onClick={() => navigate("/lists")} className="text-sm text-blue-400">← Torna alle liste</button>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/lists")} className="text-gray-400 hover:text-white p-1 -ml-1">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-white truncate">{list.name}</h1>
            <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>{list.channels.length} canali</p>
          </div>
          <button onClick={() => setShowAddDialog(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-white active:scale-95 transition-all flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Aggiungi canali</span>
            <span className="sm:hidden">Aggiungi</span>
          </button>
        </div>

        {/* Video Player */}
        {playingChannel && (
          <VideoPlayer url={playingChannel.url} channelName={playingChannel.name} onClose={() => setPlayingChannel(null)} />
        )}

        {/* Channel list */}
        <div className="rounded-xl border overflow-hidden" style={cardStyle}>
          <div className="px-4 py-3 border-b" style={{ borderColor: "hsl(220 25% 18%)" }}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca canale..."
                className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white border outline-none" style={inputStyle} />
            </div>
          </div>

          {filteredChannels.length === 0 ? (
            <div className="text-center py-12">
              <Tv2 className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: "#1a6cf5" }} />
              <p className="text-sm mb-2" style={{ color: "hsl(215 20% 50%)" }}>
                {list.channels.length === 0 ? "Nessun canale nella lista." : "Nessun risultato"}
              </p>
              {list.channels.length === 0 && (
                <button onClick={() => setShowAddDialog(true)} className="text-xs underline" style={{ color: "#1a6cf5" }}>
                  Aggiungi canali
                </button>
              )}
            </div>
          ) : (
            <div>
              {filteredChannels.map((ch) => (
                <div key={ch.id}
                  className={cn("flex items-center gap-3 px-4 py-3 border-b transition-all", playingChannel?.url === ch.url ? "bg-blue-500/10" : "hover:bg-white/3")}
                  style={{ borderColor: "hsl(220 25% 14%)" }}>
                  {ch.logo ? (
                    <img src={ch.logo} alt="" className="w-8 h-8 rounded object-contain flex-shrink-0 bg-black/30" />
                  ) : (
                    <div className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0 bg-blue-500/15">
                      <Tv2 className="w-4 h-4" style={{ color: "#1a6cf5" }} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{ch.name}</p>
                    {ch.group && <p className="text-xs truncate" style={{ color: "hsl(215 20% 50%)" }}>{ch.group}</p>}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => setPlayingChannel({ url: ch.url, name: ch.name })}
                      className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-blue-500/20 transition-all">
                      <Play className="w-4 h-4" />
                    </button>
                    <button onClick={() => removeMutation.mutate({ id, channelId: ch.id })}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add channels dialog — full screen on mobile, centered modal on desktop */}
      {showAddDialog && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70">
          <div className="w-full sm:max-w-2xl sm:mx-4 rounded-t-2xl sm:rounded-2xl border flex flex-col"
            style={{ ...cardStyle, maxHeight: "90vh" }}>
            <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0" style={{ borderColor: "hsl(220 25% 18%)" }}>
              <div>
                <h3 className="text-sm font-semibold text-white">Tutti i Canali</h3>
                <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>{allChannels?.total ?? 0} canali disponibili</p>
              </div>
              <button onClick={() => { setShowAddDialog(false); setSelectedIds(new Set()); }} className="text-gray-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b flex gap-2 flex-shrink-0" style={{ borderColor: "hsl(220 25% 18%)" }}>
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input value={addSearch} onChange={(e) => setAddSearch(e.target.value)} placeholder="Cerca..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white border outline-none" style={inputStyle} />
              </div>
              <select value={addGroup} onChange={(e) => setAddGroup(e.target.value)}
                className="px-3 py-2.5 rounded-lg text-sm text-white border outline-none flex-shrink-0" style={inputStyle}>
                <option value="">Tutti</option>
                {allChannels?.groups.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto">
              {!allChannels?.channels.length ? (
                <p className="text-center py-8 text-sm" style={{ color: "hsl(215 20% 50%)" }}>Nessun canale trovato</p>
              ) : (
                allChannels.channels.map((ch) => {
                  const alreadyIn = list.channels.some((c) => c.id === ch.id);
                  const selected = selectedIds.has(ch.id);
                  return (
                    <div key={ch.id} onClick={() => !alreadyIn && toggleSelect(ch.id)}
                      className={cn("flex items-center gap-3 px-5 py-3 border-b transition-all",
                        alreadyIn ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
                        selected ? "bg-blue-500/10" : "hover:bg-white/4")}
                      style={{ borderColor: "hsl(220 25% 14%)" }}>
                      <div className={cn("w-5 h-5 rounded border flex-shrink-0 flex items-center justify-center",
                        selected ? "bg-blue-600 border-blue-600" : "border-gray-600")}>
                        {selected && <div className="w-2.5 h-2.5 rounded-sm bg-white" />}
                      </div>
                      {ch.logo ? (
                        <img src={ch.logo} alt="" className="w-7 h-7 rounded object-contain bg-black/30 flex-shrink-0" />
                      ) : (
                        <div className="w-7 h-7 rounded flex items-center justify-center bg-blue-500/15 flex-shrink-0">
                          <Tv2 className="w-3.5 h-3.5" style={{ color: "#1a6cf5" }} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">{ch.name}</p>
                        {ch.group && <p className="text-xs truncate" style={{ color: "hsl(215 20% 50%)" }}>{ch.group}</p>}
                      </div>
                      {alreadyIn && <span className="text-xs text-gray-500 flex-shrink-0">Già aggiunto</span>}
                    </div>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between px-5 py-4 border-t flex-shrink-0" style={{ borderColor: "hsl(220 25% 18%)" }}>
              <span className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>{selectedIds.size} selezionati</span>
              <div className="flex gap-2">
                <button onClick={() => { if (allChannels?.channels.length) addMutation.mutate({ id, data: { channelIds: allChannels.channels.map((c) => c.id) } }); }}
                  disabled={addMutation.isPending} className="px-3 py-2 rounded-lg text-xs font-medium text-white border hover:bg-white/5"
                  style={{ borderColor: "hsl(220 25% 22%)" }}>Tutti</button>
                <button onClick={() => { if (selectedIds.size) addMutation.mutate({ id, data: { channelIds: Array.from(selectedIds) } }); }}
                  disabled={!selectedIds.size || addMutation.isPending}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
                  style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}>
                  {addMutation.isPending ? "..." : `Aggiungi (${selectedIds.size})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
