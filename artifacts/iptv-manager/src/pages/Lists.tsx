import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetLists, getGetListsQueryKey,
  useCreateList, useUpdateList, useDeleteList, useSetListExpiry,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { Plus, Copy, Download, Pencil, Trash2, ExternalLink, Clock, X, Check, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Lists() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: lists, isLoading } = useGetLists();

  const createMutation = useCreateList({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() }); setNewName(""); setNewMaxConn(""); toast({ title: "Lista creata" }); } },
  });
  const updateMutation = useUpdateList({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() }) },
  });
  const deleteMutation = useDeleteList({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() }); setDeleteConfirm(null); toast({ title: "Lista eliminata" }); } },
  });
  const expiryMutation = useSetListExpiry({
    mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() }); setExpiryModal(null); toast({ title: "Scadenza aggiornata" }); } },
  });

  const [newName, setNewName] = useState("");
  const [newMaxConn, setNewMaxConn] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editMaxConn, setEditMaxConn] = useState("");
  const [expiryModal, setExpiryModal] = useState<number | null>(null);
  const [expiryDate, setExpiryDate] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [maxConnModal, setMaxConnModal] = useState<number | null>(null);
  const [maxConnValue, setMaxConnValue] = useState("");

  const cardStyle = { background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" };
  const inputStyle = { background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", fontSize: "16px" };

  const copyUrl = (url: string) => { navigator.clipboard.writeText(url); toast({ title: "Link copiato!" }); };

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">Le Mie Liste</h1>
          <p className="text-sm mt-0.5" style={{ color: "hsl(215 20% 55%)" }}>Gestisci le playlist da condividere.</p>
        </div>

        {/* Create form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim())
              createMutation.mutate({ data: { name: newName.trim(), maxConnections: newMaxConn ? parseInt(newMaxConn) : undefined } });
          }}
          className="flex gap-2 flex-wrap"
        >
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome nuova lista..."
            className="flex-1 min-w-0 px-4 py-3 rounded-xl text-sm text-white border outline-none" style={inputStyle} />
          <input value={newMaxConn} onChange={(e) => setNewMaxConn(e.target.value)} placeholder="Max utenti" type="number" min="1"
            className="w-28 px-3 py-3 rounded-xl text-sm text-white border outline-none" style={inputStyle} />
          <button type="submit" disabled={!newName.trim() || createMutation.isPending}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-40 active:scale-95 transition-all whitespace-nowrap"
            style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}>
            <Plus className="w-4 h-4" />
            Crea
          </button>
        </form>

        {isLoading ? (
          <div className="text-center py-12" style={{ color: "hsl(215 20% 50%)" }}>Caricamento...</div>
        ) : !lists?.length ? (
          <div className="rounded-xl border p-10 text-center" style={cardStyle}>
            <p className="text-sm" style={{ color: "hsl(215 20% 50%)" }}>Nessuna lista — creane una qui sopra.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {lists.map((list) => (
              <div key={list.id} className="rounded-xl border p-4" style={cardStyle}>
                <div className="flex items-start gap-3">
                  {/* Toggle */}
                  <button
                    onClick={() => updateMutation.mutate({ id: list.id, data: { enabled: !list.enabled } })}
                    className={cn("mt-0.5 w-10 h-5 rounded-full flex-shrink-0 relative transition-all", list.enabled ? "bg-blue-600" : "bg-gray-600")}
                  >
                    <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", list.enabled ? "left-5" : "left-0.5")} />
                  </button>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    {editingId === list.id ? (
                      <div className="space-y-2">
                        <div className="flex gap-2 items-center">
                          <input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus
                            className="flex-1 px-3 py-1.5 rounded-lg text-sm text-white border outline-none min-w-0"
                            style={{ background: "hsl(220 30% 14%)", borderColor: "#1a6cf5", fontSize: "16px" }}
                            onKeyDown={(e) => { if (e.key === "Escape") setEditingId(null); }} />
                          <button onClick={() => { updateMutation.mutate({ id: list.id, data: { name: editName.trim(), maxConnections: editMaxConn ? parseInt(editMaxConn) : 0 } }); setEditingId(null); }} className="text-green-400 p-1"><Check className="w-4 h-4" /></button>
                          <button onClick={() => setEditingId(null)} className="text-gray-400 p-1"><X className="w-4 h-4" /></button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-gray-500" />
                          <input value={editMaxConn} onChange={(e) => setEditMaxConn(e.target.value)} placeholder="Max utenti (0 = illimitato)" type="number" min="0"
                            className="w-full px-3 py-1.5 rounded-lg text-sm text-white border outline-none"
                            style={{ background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)", fontSize: "16px" }} />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-white truncate">{list.name}</span>
                          {!list.enabled && <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/20">Off</span>}
                          {list.expiresAt && <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/20">Scade {new Date(list.expiresAt).toLocaleDateString("it-IT")}</span>}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>{list.channelCount} canali</span>
                          {list.maxConnections ? (
                            <span className={cn("text-xs flex items-center gap-1",
                              (list.activeConnections ?? 0) >= list.maxConnections ? "text-red-400" : "text-emerald-400")}>
                              <Users className="w-3 h-3" />
                              {list.activeConnections ?? 0}/{list.maxConnections}
                            </span>
                          ) : (list.activeConnections ?? 0) > 0 ? (
                            <span className="text-xs text-emerald-400 flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {list.activeConnections} attivi
                            </span>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0 flex-wrap justify-end">
                    <button onClick={() => copyUrl(list.m3uUrl ?? "")} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5" title="Copia link M3U"><Copy className="w-4 h-4" /></button>
                    <a href={list.m3uUrl} download={`${list.name}.m3u8`} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5" title="Scarica M3U8"><Download className="w-4 h-4" /></a>
                    <button
                      onClick={() => { setMaxConnModal(list.id); setMaxConnValue(list.maxConnections?.toString() ?? ""); }}
                      className={cn("p-2 rounded-lg transition-all", list.maxConnections ? "text-blue-400 bg-blue-400/10" : "text-gray-400 hover:text-blue-400 hover:bg-blue-400/10")}
                      title="Limite utenti"
                    >
                      <Users className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { setExpiryModal(list.id); if (list.expiresAt) { const d = new Date(list.expiresAt); setExpiryDate(d.toISOString().split("T")[0]); setExpiryTime(d.toTimeString().slice(0, 5)); } else { setExpiryDate(""); setExpiryTime(""); } }}
                      className="p-2 rounded-lg text-gray-400 hover:text-amber-400 hover:bg-amber-400/10" title="Scadenza"
                    >
                      <Clock className="w-4 h-4" />
                    </button>
                    <button onClick={() => { setEditingId(list.id); setEditName(list.name); setEditMaxConn(list.maxConnections?.toString() ?? ""); }} className="p-2 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-blue-400/10" title="Rinomina"><Pencil className="w-4 h-4" /></button>
                    <Link href={`/lists/${list.id}`}><button className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5" title="Apri"><ExternalLink className="w-4 h-4" /></button></Link>
                    {deleteConfirm === list.id ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => deleteMutation.mutate({ id: list.id })} className="px-2 py-1 rounded text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">Elimina</button>
                        <button onClick={() => setDeleteConfirm(null)} className="p-1 text-gray-400"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <button onClick={() => setDeleteConfirm(list.id)} className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-400/10" title="Elimina"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Max connections modal */}
      {maxConnModal !== null && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4">
          <div className="rounded-2xl border p-5 w-full max-w-sm space-y-4" style={cardStyle}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Limite connessioni simultane</h3>
                <p className="text-xs mt-0.5" style={{ color: "hsl(215 20% 50%)" }}>0 o vuoto = nessun limite</p>
              </div>
              <button onClick={() => setMaxConnModal(null)} className="text-gray-400"><X className="w-4 h-4" /></button>
            </div>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="number" min="0" value={maxConnValue} onChange={(e) => setMaxConnValue(e.target.value)}
                placeholder="Es. 1 per uso singolo, 2 per coppia..."
                className="w-full pl-9 pr-4 py-3 rounded-xl text-sm text-white border outline-none"
                style={inputStyle}
                autoFocus
              />
            </div>
            {maxConnValue && parseInt(maxConnValue) > 0 && (
              <p className="text-xs px-3 py-2 rounded-lg bg-blue-500/10 text-blue-300 border border-blue-500/20">
                ✓ Se più di <strong>{maxConnValue}</strong> {parseInt(maxConnValue) === 1 ? "utente tenta" : "utenti tentano"} di guardare contemporaneamente, il flusso verrà bloccato.
              </p>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => { updateMutation.mutate({ id: maxConnModal, data: { maxConnections: maxConnValue ? parseInt(maxConnValue) : 0 } }); setMaxConnModal(null); toast({ title: "Limite aggiornato" }); }}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white"
                style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
              >Salva</button>
              <button
                onClick={() => { updateMutation.mutate({ id: maxConnModal, data: { maxConnections: 0 } }); setMaxConnModal(null); toast({ title: "Limite rimosso" }); }}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 border border-gray-600"
              >Rimuovi</button>
            </div>
          </div>
        </div>
      )}

      {/* Expiry modal */}
      {expiryModal !== null && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4">
          <div className="rounded-2xl border p-5 w-full max-w-sm space-y-4" style={cardStyle}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Scadenza lista</h3>
              <button onClick={() => setExpiryModal(null)} className="text-gray-400"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-xs text-gray-400 mb-1 block">Data</label>
                <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm text-white border outline-none"
                  style={{ ...inputStyle, colorScheme: "dark" }} />
              </div>
              <div className="flex-1">
                <label className="text-xs text-gray-400 mb-1 block">Ora</label>
                <input type="time" value={expiryTime} onChange={(e) => setExpiryTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm text-white border outline-none"
                  style={{ ...inputStyle, colorScheme: "dark" }} />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { if (expiryDate) { const dt = expiryTime ? `${expiryDate}T${expiryTime}:00.000Z` : `${expiryDate}T23:59:00.000Z`; expiryMutation.mutate({ id: expiryModal, data: { expiresAt: dt } }); } }}
                disabled={!expiryDate}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
              >Salva</button>
              <button onClick={() => expiryMutation.mutate({ id: expiryModal, data: { expiresAt: null } })}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 border border-red-500/30">Rimuovi</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
