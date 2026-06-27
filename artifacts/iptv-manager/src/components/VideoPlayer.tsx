import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { X, AlertCircle } from "lucide-react";

interface VideoPlayerProps {
  url: string;
  channelName?: string;
  onClose: () => void;
}

export function VideoPlayer({ url, channelName, onClose }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setError(null);

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: false });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          setError("Errore durante la riproduzione del canale");
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url;
      video.play().catch(() => {});
    } else {
      setError("Formato non supportato da questo browser");
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [url]);

  return (
    <div className="rounded-xl border overflow-hidden" style={{ background: "#000", borderColor: "hsl(220 25% 18%)" }}>
      <div className="flex items-center justify-between px-4 py-2.5" style={{ background: "hsl(222 55% 11%)", borderBottom: "1px solid hsl(220 25% 18%)" }}>
        <span className="text-sm font-medium text-white truncate">{channelName ?? "Player"}</span>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-400/10 transition-all ml-2 flex-shrink-0"
        >
          <X className="w-3.5 h-3.5" />
          Chiudi Player
        </button>
      </div>
      {error ? (
        <div className="flex items-center justify-center gap-2 py-12 text-red-400 text-sm">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      ) : (
        <video
          ref={videoRef}
          className="w-full"
          style={{ maxHeight: "360px", background: "#000" }}
          controls
          autoPlay
          playsInline
        />
      )}
    </div>
  );
}
