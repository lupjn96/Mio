import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPlaylist, getGetPlaylistQueryKey,
  useRestoreBackup,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Copy, Download, Upload, Link2, ArchiveRestore, FileDown, Tv2, RefreshCw, Trash2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Playlist() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: playlist } = useGetPlaylist();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importUrl, setImportUrl] = useState("");
  const [replaceChannels, setReplaceChannels] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; total: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const restoreMutation = useRestoreBackup({
    mutation: {
      onSuccess: () => {
        toast({ title: "Ripristino completato" });
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey() });
      },
      onError: () => toast({ title: "Errore ripristino", variant: "destructive" }),
    },
  });

  const m3uUrl = playlist?.url ?? `${window.location.origin}/api/m/main.m3u8`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Link copiato!" });
  };

  const downloadBackup = async () => {
    const res = await fetch("/api/backup", { credentials: "include" });
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "iptv-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        restoreMutation.mutate({ data });
      } catch {
        toast({ title: "File non valido", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleImportM3u = async () => {
    if (!importUrl.trim()) return;
    setImporting(true);
    setImportError(null);
    setImportResult(null);
    try {
      const res = await fetch("/api/import-m3u", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ url: importUrl.trim(), replace: replaceChannels }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error ?? "Errore durante l'importazione");
      } else {
        setImportResult({ imported: data.imported, total: data.total });
        setImportUrl("");
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey() });
        toast({ title: `Importati ${data.imported} canali!` });
      }
    } catch (err: any) {
      setImportError("Errore di rete: " + err.message);
    } finally {
      setImporting(false);
    }
  };

  const cardStyle = {
    background: "hsl(222 55% 11%)",
    borderColor: "hsl(220 25% 18%)",
  };
  const inputStyle = {
    background: "hsl(220 30% 14%)",
    borderColor: "hsl(220 25% 22%)",
  };

  return (
    <Layout>
      <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">
        <h1 className="text-xl font-bold text-white">Playlist</h1>

        {/* ── M3U Import from URL ── */}
        <div className="rounded-xl border p-4 md:p-5 space-y-4" style={cardStyle}>
          <div className="flex items-center gap-2">
            <Tv2 className="w-4 h-4 flex-shrink-0" style={{ color: "#1a6cf5" }} />
            <h2 className="text-sm font-semibold text-white">Importa playlist M3U da URL</h2>
          </div>
          <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>
            Incolla l'URL della tua playlist M3U o M3U8. I canali verranno importati nel database.
          </p>

          <input
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="https://esempio.com/playlist.m3u"
            className="w-full px-3 py-2.5 rounded-xl text-sm text-white border outline-none font-mono"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleImportM3u()}
          />

          <div className="flex items-center justify-between flex-wrap gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <button
                type="button"
                onClick={() => setReplaceChannels(!replaceChannels)}
                className={cn(
                  "w-9 h-5 rounded-full relative transition-all flex-shrink-0",
                  replaceChannels ? "bg-orange-500" : "bg-gray-600"
                )}
              >
                <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", replaceChannels ? "left-4" : "left-0.5")} />
              </button>
              <span className="text-xs text-gray-300">
                {replaceChannels ? (
                  <span className="text-orange-400 font-medium">Sostituisci tutti i canali esistenti</span>
                ) : (
                  "Aggiungi ai canali esistenti"
                )}
              </span>
            </label>

            <button
              onClick={handleImportM3u}
              disabled={!importUrl.trim() || importing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-40 transition-all"
              style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
            >
              {importing ? (
                <><RefreshCw className="w-4 h-4 animate-spin" />Importazione...</>
              ) : (
                <><Tv2 className="w-4 h-4" />Importa canali</>
              )}
            </button>
          </div>

          {replaceChannels && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-orange-500/10 border border-orange-500/20">
              <AlertTriangle className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-orange-300">
                Attenzione: tutti i canali esistenti verranno eliminati prima di importare quelli nuovi.
              </p>
            </div>
          )}

          {importError && (
            <div className="px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              {importError}
            </div>
          )}

          {importResult && (
            <div className="px-3 py-2.5 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-medium">
              ✓ Importati <strong>{importResult.imported}</strong> canali su {importResult.total} trovati nella playlist.
            </div>
          )}
        </div>

        {/* ── Main M3U Link ── */}
        <div className="rounded-xl border p-4 md:p-5 space-y-4" style={cardStyle}>
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 flex-shrink-0" style={{ color: "#1a6cf5" }} />
            <h2 className="text-sm font-semibold text-white">Link M3U8 principale</h2>
          </div>
          <div className="flex gap-2">
            <input
              readOnly
              value={m3uUrl}
              className="flex-1 px-3 py-2.5 rounded-xl text-xs font-mono text-gray-300 border outline-none min-w-0"
              style={inputStyle}
            />
            <button
              onClick={() => copyToClipboard(m3uUrl)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-white border transition-all hover:bg-white/5 flex-shrink-0"
              style={{ borderColor: "hsl(220 25% 22%)" }}
              title="Copia link"
            >
              <Copy className="w-4 h-4" />
            </button>
            <a
              href={m3uUrl}
              download="main.m3u8"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-white border transition-all hover:bg-white/5 flex-shrink-0"
              style={{ borderColor: "hsl(220 25% 22%)" }}
              title="Scarica file"
            >
              <Download className="w-4 h-4" />
            </a>
          </div>
          {playlist && (
            <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>
              {playlist.totalChannels} canali totali disponibili
            </p>
          )}
        </div>

        {/* ── Backup & Restore ── */}
        <div className="rounded-xl border p-4 md:p-5 space-y-4" style={cardStyle}>
          <div className="flex items-center gap-2">
            <ArchiveRestore className="w-4 h-4 flex-shrink-0" style={{ color: "#1a6cf5" }} />
            <h2 className="text-sm font-semibold text-white">Backup & Ripristino</h2>
          </div>
          <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>
            Esporta liste, canali e VOD in un file JSON. Importa per ripristinare.
          </p>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={downloadBackup}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white border transition-all hover:bg-white/5"
              style={{ borderColor: "hsl(220 25% 22%)" }}
            >
              <FileDown className="w-4 h-4" />
              Scarica Backup
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={restoreMutation.isPending}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
            >
              <Upload className="w-4 h-4" />
              {restoreMutation.isPending ? "Ripristino..." : "Ripristina da file"}
            </button>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleRestoreFile} />
          </div>
        </div>
      </div>
    </Layout>
  );
}
