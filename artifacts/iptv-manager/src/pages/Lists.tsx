import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetLists, getGetListsQueryKey,
  useCreateList, useUpdateList, useDeleteList, useSetListExpiry,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import {
  Plus, Copy, Download, Pencil, Trash2, ExternalLink, Clock, X, Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Lists() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: lists, isLoading } = useGetLists();

  const createMutation = useCreateList({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() });
        setNewName("");
        toast({ title: "Lista creata" });
      },
    },
  });
  const updateMutation = useUpdateList({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() });
      },
    },
  });
  const deleteMutation = useDeleteList({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() });
        toast({ title: "Lista eliminata" });
      },
    },
  });
  const expiryMutation = useSetListExpiry({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetListsQueryKey() });
        setExpiryModal(null);
        toast({ title: "Scadenza impostata" });
      },
    },
  });

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [expiryModal, setExpiryModal] = useState<number | null>(null);
  const [expiryDate, setExpiryDate] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createMutation.mutate({ data: { name: newName.trim() } });
  };

  const handleToggleEnabled = (id: number, enabled: boolean) => {
    updateMutation.mutate({ id, data: { enabled: !enabled } });
  };

  const handleSaveName = (id: number) => {
    if (!editName.trim()) return;
    updateMutation.mutate({ id, data: { name: editName.trim() } });
    setEditingId(null);
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
    setDeleteConfirm(null);
  };

  const handleSaveExpiry = (id: number) => {
    if (!expiryDate) return;
    const dt = expiryTime ? `${expiryDate}T${expiryTime}:00.000Z` : `${expiryDate}T23:59:00.000Z`;
    expiryMutation.mutate({ id, data: { expiresAt: dt } });
  };

  const handleRemoveExpiry = (id: number) => {
    expiryMutation.mutate({ id, data: { expiresAt: null } });
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({ title: "Link M3U8" });
  };

  return (
    <Layout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Le Mie Liste</h1>
            <p className="text-sm mt-0.5" style={{ color: "hsl(215 20% 55%)" }}>
              Gestisci le tue playlist personalizzate.
            </p>
          </div>
        </div>

        {/* Create form */}
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome nuova lista..."
            className="flex-1 px-4 py-2.5 rounded-xl text-sm text-white border outline-none focus:border-blue-500/50 transition-all"
            style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}
          />
          <button
            type="submit"
            disabled={!newName.trim() || createMutation.isPending}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
          >
            <Plus className="w-4 h-4" />
            Crea Nuova Lista
          </button>
        </form>

        {/* Lists */}
        {isLoading ? (
          <div className="text-center py-12" style={{ color: "hsl(215 20% 50%)" }}>
            Caricamento...
          </div>
        ) : !lists || lists.length === 0 ? (
          <div className="rounded-xl border p-12 text-center" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
            <p className="text-sm" style={{ color: "hsl(215 20% 50%)" }}>Nessuna lista esistente.</p>
            <p className="text-xs mt-1" style={{ color: "hsl(215 20% 40%)" }}>Oppure crea una nuova lista</p>
          </div>
        ) : (
          <div className="space-y-3">
            {lists.map((list) => (
              <div
                key={list.id}
                className="rounded-xl border p-4"
                style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}
              >
                <div className="flex items-start gap-3">
                  {/* Enable toggle */}
                  <button
                    onClick={() => handleToggleEnabled(list.id, list.enabled)}
                    className={cn(
                      "mt-0.5 w-10 h-5 rounded-full flex-shrink-0 relative transition-all",
                      list.enabled ? "bg-blue-600" : "bg-gray-600"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all",
                        list.enabled ? "left-5" : "left-0.5"
                      )}
                    />
                  </button>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    {editingId === list.id ? (
                      <div className="flex gap-2">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Nome della lista"
                          className="flex-1 px-3 py-1.5 rounded-lg text-sm text-white border outline-none"
                          style={{ background: "hsl(220 30% 14%)", borderColor: "#1a6cf5" }}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveName(list.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                        />
                        <button onClick={() => handleSaveName(list.id)} className="text-green-400 hover:text-green-300 p-1">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="text-gray-400 hover:text-gray-300 p-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white truncate">{list.name}</span>
                        {!list.enabled && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/20">
                            Disabilitata
                          </span>
                        )}
                        {list.expiresAt && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/20">
                            Scade: {new Date(list.expiresAt).toLocaleDateString("it-IT")}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>
                        {list.channelCount} canali
                      </span>
                      {!list.expiresAt && (
                        <span className="text-xs" style={{ color: "hsl(215 20% 40%)" }}>
                          Nessuna scadenza
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => copyUrl(list.m3uUrl ?? "")}
                      className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
                      title="Copia link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={list.m3uUrl}
                      download={`${list.name}.m3u8`}
                      className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
                      title="Scarica file M3U8"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => {
                        setExpiryModal(list.id);
                        if (list.expiresAt) {
                          const d = new Date(list.expiresAt);
                          setExpiryDate(d.toISOString().split("T")[0]);
                          setExpiryTime(d.toTimeString().slice(0, 5));
                        } else {
                          setExpiryDate(""); setExpiryTime("");
                        }
                      }}
                      className="p-2 rounded-lg text-gray-400 hover:text-amber-400 hover:bg-amber-400/10 transition-all"
                      title="Scadenza lista"
                    >
                      <Clock className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { setEditingId(list.id); setEditName(list.name); }}
                      className="p-2 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 transition-all"
                      title="Modifica Lista"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <Link href={`/lists/${list.id}`}>
                      <button className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all" title="Apri">
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </Link>
                    {deleteConfirm === list.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDelete(list.id)}
                          className="px-2 py-1 rounded text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30"
                        >
                          Conferma
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="p-1 text-gray-400 hover:text-gray-200"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(list.id)}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                        title="Lista eliminata"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Expiry modal */}
        {expiryModal !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="rounded-2xl border p-6 w-full max-w-sm space-y-4" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Scadenza lista</h3>
                <button onClick={() => setExpiryModal(null)} className="text-gray-400 hover:text-gray-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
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
                  onClick={() => handleSaveExpiry(expiryModal)}
                  disabled={!expiryDate}
                  className="flex-1 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                  style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
                >
                  Salva scadenza
                </button>
                <button
                  onClick={() => handleRemoveExpiry(expiryModal)}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10"
                >
                  Rimuovi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
