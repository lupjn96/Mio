import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetVod, getGetVodQueryKey,
  useCreateVodItem, useUpdateVodItem, useDeleteVodItem,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Plus, Trash2, Pencil, X, Film, Tv2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const emptyForm = {
  type: "movie" as "movie" | "series",
  title: "",
  year: "" as string | number,
  category: "",
  season: "" as string | number,
  episode: "" as string | number,
  episodeTitle: "",
  posterUrl: "",
  sourceUrl: "",
  videoUrl: "",
  description: "",
  enabled: true,
};

export default function Vod() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data: items, isLoading } = useGetVod(
    { search: search || undefined, category: category || undefined, type: type || undefined },
    { query: { queryKey: getGetVodQueryKey({ search: search || undefined, category: category || undefined, type: type || undefined }) } }
  );

  const createMutation = useCreateVodItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetVodQueryKey() });
        setShowForm(false);
        setForm({ ...emptyForm });
        toast({ title: "Contenuto aggiunto" });
      },
      onError: () => toast({ title: "Errore durante il salvataggio", variant: "destructive" }),
    },
  });
  const updateMutation = useUpdateVodItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetVodQueryKey() });
        setShowForm(false); setEditId(null); setForm({ ...emptyForm });
        toast({ title: "Contenuto aggiornato" });
      },
      onError: () => toast({ title: "Errore durante il salvataggio", variant: "destructive" }),
    },
  });
  const deleteMutation = useDeleteVodItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetVodQueryKey() });
        setDeleteConfirm(null);
        toast({ title: "Contenuto eliminato" });
      },
      onError: () => toast({ title: "Errore durante l'eliminazione", variant: "destructive" }),
    },
  });

  const categories = [...new Set(items?.map((v) => v.category).filter(Boolean) as string[])];

  const setField = (field: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.videoUrl) return;
    const payload = {
      type: form.type,
      title: form.title,
      videoUrl: form.videoUrl,
      year: form.year ? Number(form.year) : null,
      category: form.category || null,
      season: form.season ? Number(form.season) : null,
      episode: form.episode ? Number(form.episode) : null,
      episodeTitle: form.episodeTitle || null,
      posterUrl: form.posterUrl || null,
      sourceUrl: form.sourceUrl || null,
      description: form.description || null,
      enabled: form.enabled,
    };
    if (editId !== null) {
      updateMutation.mutate({ id: editId, data: payload });
    } else {
      createMutation.mutate({ data: payload });
    }
  };

  const startEdit = (item: NonNullable<typeof items>[0]) => {
    setEditId(item.id);
    setForm({
      type: item.type as "movie" | "series",
      title: item.title,
      year: item.year ?? "",
      category: item.category ?? "",
      season: item.season ?? "",
      episode: item.episode ?? "",
      episodeTitle: item.episodeTitle ?? "",
      posterUrl: item.posterUrl ?? "",
      sourceUrl: item.sourceUrl ?? "",
      videoUrl: item.videoUrl,
      description: item.description ?? "",
      enabled: item.enabled,
    });
    setShowForm(true);
  };

  const handleToggleEnabled = (item: NonNullable<typeof items>[0]) => {
    updateMutation.mutate({ id: item.id, data: { enabled: !item.enabled } });
  };

  const inputStyle = {
    background: "hsl(220 30% 14%)",
    borderColor: "hsl(220 25% 22%)",
  };

  const inputClass = "w-full px-3 py-2 rounded-lg text-sm text-white border outline-none focus:border-blue-500/50 transition-all";

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">VOD</h1>
          <button
            onClick={() => { setShowForm(true); setEditId(null); setForm({ ...emptyForm }); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
            style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
          >
            <Plus className="w-4 h-4" />
            Aggiungi contenuto
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca titolo, categoria..."
            className="flex-1 min-w-48 px-3 py-2 rounded-lg text-sm text-white border outline-none"
            style={inputStyle}
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm text-white border outline-none"
            style={inputStyle}
          >
            <option value="">Tipo</option>
            <option value="movie">Film</option>
            <option value="series">Serie</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm text-white border outline-none"
            style={inputStyle}
          >
            <option value="">Tutte le categorie</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Caricamento...</div>
        ) : !items || items.length === 0 ? (
          <div className="rounded-xl border p-12 text-center" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
            <Film className="w-10 h-10 mx-auto mb-3 opacity-30 text-blue-400" />
            <p className="text-sm" style={{ color: "hsl(215 20% 50%)" }}>Nessun contenuto VOD</p>
            <p className="text-xs mt-1" style={{ color: "hsl(215 20% 40%)" }}>Nessun risultato per i filtri selezionati.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "rounded-xl border overflow-hidden flex flex-col",
                  !item.enabled && "opacity-60"
                )}
                style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}
              >
                {/* Poster */}
                <div className="aspect-[2/3] bg-black/40 relative overflow-hidden flex-shrink-0">
                  {item.posterUrl ? (
                    <img src={item.posterUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      {item.type === "series" ? (
                        <Tv2 className="w-10 h-10 opacity-20 text-blue-400" />
                      ) : (
                        <Film className="w-10 h-10 opacity-20 text-blue-400" />
                      )}
                    </div>
                  )}
                  <div className="absolute top-1.5 left-1.5">
                    <span className={cn(
                      "text-xs px-1.5 py-0.5 rounded font-medium",
                      item.type === "movie" ? "bg-blue-600/80 text-white" : "bg-purple-600/80 text-white"
                    )}>
                      {item.type === "movie" ? "Film" : "Serie"}
                    </span>
                  </div>
                  {!item.enabled && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="text-xs text-gray-300 px-2 py-1 rounded bg-black/60">Disabilitato</span>
                    </div>
                  )}
                </div>
                {/* Info */}
                <div className="p-2.5 flex flex-col gap-1.5 flex-1">
                  <p className="text-xs font-medium text-white leading-snug line-clamp-2">{item.title}</p>
                  {item.year && <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>{item.year}</p>}
                  {item.category && (
                    <p className="text-xs truncate" style={{ color: "hsl(215 20% 50%)" }}>{item.category}</p>
                  )}
                  <div className="flex items-center gap-1 mt-auto pt-1">
                    <button
                      onClick={() => handleToggleEnabled(item)}
                      className={cn(
                        "flex-1 py-1 rounded text-xs font-medium transition-all",
                        item.enabled
                          ? "bg-green-500/15 text-green-400 border border-green-500/20 hover:bg-green-500/25"
                          : "bg-gray-500/15 text-gray-400 border border-gray-500/20 hover:bg-gray-500/25"
                      )}
                    >
                      {item.enabled ? "On" : "Off"}
                    </button>
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 rounded text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {deleteConfirm === item.id ? (
                      <div className="flex gap-0.5">
                        <button
                          onClick={() => deleteMutation.mutate({ id: item.id })}
                          className="p-1.5 rounded bg-red-500/20 text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                        <button onClick={() => setDeleteConfirm(null)} className="p-1.5 text-gray-400">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(item.id)}
                        className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* VOD Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            className="w-full max-w-lg rounded-2xl border flex flex-col overflow-hidden"
            style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)", maxHeight: "90vh" }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0" style={{ borderColor: "hsl(220 25% 18%)" }}>
              <h3 className="text-sm font-semibold text-white">
                {editId !== null ? "Modifica contenuto" : "Aggiungi contenuto"}
              </h3>
              <button onClick={() => { setShowForm(false); setEditId(null); }} className="text-gray-400 hover:text-gray-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Tipo</label>
                <select value={form.type} onChange={(e) => setField("type", e.target.value)} className={inputClass} style={inputStyle}>
                  <option value="movie">Film</option>
                  <option value="series">Serie</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Titolo *</label>
                <input value={form.title} onChange={(e) => setField("title", e.target.value)} placeholder="es. Il Padrino" className={inputClass} style={inputStyle} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Anno</label>
                  <input type="number" value={form.year} onChange={(e) => setField("year", e.target.value)} placeholder="es. 1972" className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Categoria</label>
                  <input value={form.category} onChange={(e) => setField("category", e.target.value)} placeholder="es. Drammatico, Azione, Thriller..." className={inputClass} style={inputStyle} />
                </div>
              </div>
              {form.type === "series" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Stagione</label>
                    <input type="number" value={form.season} onChange={(e) => setField("season", e.target.value)} placeholder="es. 1" className={inputClass} style={inputStyle} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Episodio</label>
                    <input type="number" value={form.episode} onChange={(e) => setField("episode", e.target.value)} placeholder="es. Pilot" className={inputClass} style={inputStyle} />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-gray-400 mb-1 block">Titolo episodio</label>
                    <input value={form.episodeTitle} onChange={(e) => setField("episodeTitle", e.target.value)} className={inputClass} style={inputStyle} />
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs text-gray-400 mb-1 block">URL Locandina</label>
                <input value={form.posterUrl} onChange={(e) => setField("posterUrl", e.target.value)} placeholder="https://..." className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">URL Sorgente (sito originale)</label>
                <input value={form.sourceUrl} onChange={(e) => setField("sourceUrl", e.target.value)} placeholder="https://sito-originale.it/film/..." className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">URL Video diretto</label>
                <input value={form.videoUrl} onChange={(e) => setField("videoUrl", e.target.value)} placeholder="https://..." className={inputClass} style={inputStyle} required />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Descrizione</label>
                <textarea value={form.description} onChange={(e) => setField("description", e.target.value)} placeholder="Trama, note..." rows={3} className={inputClass} style={inputStyle} />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setField("enabled", !form.enabled)}
                  className={cn("w-10 h-5 rounded-full relative transition-all", form.enabled ? "bg-blue-600" : "bg-gray-600")}
                >
                  <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", form.enabled ? "left-5" : "left-0.5")} />
                </button>
                <label className="text-xs text-gray-300">
                  {form.enabled ? "Contenuto abilitato" : "Off"} — Se disabilitato, non appare nella playlist M3U
                </label>
              </div>
            </form>
            <div className="px-5 py-4 border-t flex justify-end gap-2 flex-shrink-0" style={{ borderColor: "hsl(220 25% 18%)" }}>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditId(null); }}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 border hover:bg-white/5 transition-all"
                style={{ borderColor: "hsl(220 25% 22%)" }}
              >
                Annulla
              </button>
              <button
                type="submit"
                form=""
                onClick={handleSubmit as any}
                disabled={!form.title || !form.videoUrl || createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
              >
                {editId !== null ? "Salva" : "Aggiungi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
