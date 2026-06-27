import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

interface ParsedChannel {
  name: string;
  url: string;
  logo: string | null;
  group: string | null;
}

function parseM3U(text: string): ParsedChannel[] {
  const lines = text.split(/\r?\n/);
  const channels: ParsedChannel[] = [];
  let current: Partial<ParsedChannel> | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line === "#EXTM3U") continue;

    if (line.startsWith("#EXTINF")) {
      current = { name: "", url: null as any, logo: null, group: null };

      // Extract tvg-logo
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      if (logoMatch) current.logo = logoMatch[1] || null;

      // Extract group-title
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      if (groupMatch) current.group = groupMatch[1] || null;

      // Extract channel name (after the last comma)
      const nameMatch = line.match(/,(.+)$/);
      if (nameMatch) current.name = nameMatch[1].trim();
    } else if (line.startsWith("http") && current) {
      current.url = line;
      if (current.name && current.url) {
        channels.push(current as ParsedChannel);
      }
      current = null;
    } else if (!line.startsWith("#") && line.length > 0 && current) {
      // Could be a non-http URL (rtsp, etc.)
      current.url = line;
      if (current.name && current.url) {
        channels.push(current as ParsedChannel);
      }
      current = null;
    }
  }

  return channels;
}

router.post("/import-m3u", async (req: Request, res: Response) => {
  try {
    const { url, replace } = req.body;
    if (!url) return res.status(400).json({ error: "URL obbligatorio" });

    // Fetch the M3U file
    let text: string;
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "IPTV-Manager/1.0" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        return res.status(400).json({ error: `Errore nel fetch: HTTP ${response.status}` });
      }
      text = await response.text();
    } catch (err: any) {
      return res.status(400).json({ error: `Impossibile scaricare la playlist: ${err.message}` });
    }

    if (!text.includes("#EXTM3U") && !text.includes("#EXTINF")) {
      return res.status(400).json({ error: "Il file non sembra una playlist M3U valida" });
    }

    const channels = parseM3U(text);
    if (channels.length === 0) {
      return res.status(400).json({ error: "Nessun canale trovato nella playlist" });
    }

    if (replace) {
      await db.delete(channelsTable);
    }

    // Insert in batches of 500
    let imported = 0;
    const batchSize = 500;
    for (let i = 0; i < channels.length; i += batchSize) {
      const batch = channels.slice(i, i + batchSize);
      await db.insert(channelsTable).values(
        batch.map((c) => ({
          name: c.name,
          url: c.url,
          logo: c.logo || null,
          group: c.group || null,
        }))
      );
      imported += batch.length;
    }

    res.json({ success: true, imported, total: channels.length });
  } catch (err: any) {
    res.status(500).json({ error: "Errore durante l'importazione: " + err.message });
  }
});

export default router;
