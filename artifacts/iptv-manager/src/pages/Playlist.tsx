import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPlaylist, getGetPlaylistQueryKey,
  useGetBackup,
  useRestoreBackup,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Copy, Download, Upload, Link2, ArchiveRestore } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Playlist() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: playlist } = useGetPlaylist();
  const { data: backup } = useGetBackup({
    query: { enabled: false, queryKey: getGetPlaylistQueryKey() },
  });

  const restoreMutation = useRestoreBackup({
    mutation: {
      onSuccess: () => {
        toast({ title: "Ripristino completato" });
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey() });
      },
      onError: () => {
        toast({ title: "Errore ripristino", variant: "destructive" });
      },
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copia link" });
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
    toast({ title: "Scarica file" });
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
        toast({ title: "Errore ripristino", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const m3uUrl = playlist?.url ?? `${window.location.origin}/api/m/main.m3u8`;

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <h1 className="text-xl font-bold text-white">Playlist</h1>

        {/* M3U Link */}
        <div className="rounded-xl border p-5 space-y-4" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4" style={{ color: "#1a6cf5" }} />
            <h2 className="text-sm font-semibold text-white">Link M3U8 principale</h2>
          </div>
          <div className="flex gap-2">
            <input
              readOnly
              value={m3uUrl}
              className="flex-1 px-3 py-2.5 rounded-lg text-sm font-mono text-gray-300 border outline-none"
              style={{ background: "hsl(220 30% 14%)", borderColor: "hsl(220 25% 22%)" }}
            />
            <button
              onClick={() => copyToClipboard(m3uUrl)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium text-white border transition-all hover:bg-white/5"
              style={{ borderColor: "hsl(220 25% 22%)" }}
              title="Copia link"
            >
              <Copy className="w-4 h-4" />
            </button>
            <a
              href={m3uUrl}
              download="main.m3u8"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium text-white border transition-all hover:bg-white/5"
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

        {/* Backup & Restore */}
        <div className="rounded-xl border p-5 space-y-4" style={{ background: "hsl(222 55% 11%)", borderColor: "hsl(220 25% 18%)" }}>
          <div className="flex items-center gap-2">
            <ArchiveRestore className="w-4 h-4" style={{ color: "#1a6cf5" }} />
            <h2 className="text-sm font-semibold text-white">Backup & Ripristino</h2>
          </div>
          <p className="text-xs" style={{ color: "hsl(215 20% 50%)" }}>
            Esporta tutte le liste, canali e contenuti VOD in un file JSON. Importa per ripristinare.
          </p>
          <div className="flex gap-3">
            <button
              onClick={downloadBackup}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white border transition-all hover:bg-white/5"
              style={{ borderColor: "hsl(220 25% 22%)" }}
            >
              <Download className="w-4 h-4" />
              Scarica Backup
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={restoreMutation.isPending}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-all disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #1a6cf5, #0d4fd9)" }}
            >
              <Upload className="w-4 h-4" />
              {restoreMutation.isPending ? "Ripristino..." : "Ripristina"}
            </button>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleRestoreFile} />
          </div>
        </div>
      </div>
    </Layout>
  );
}
