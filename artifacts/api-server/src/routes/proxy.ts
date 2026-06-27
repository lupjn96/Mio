import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable, listChannelsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { touchToken, getTokenListId } from "../lib/connectionTracker";

const router = Router();

function encodeUrl(url: string): string {
  return Buffer.from(url).toString("base64url");
}

function decodeUrl(encoded: string): string {
  return Buffer.from(encoded, "base64url").toString("utf-8");
}

function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).toString();
  } catch {
    return relative;
  }
}

function rewriteM3u8(content: string, baseUrl: string, proxyBase: string, token: string): string {
  const lines = content.split("\n");
  const result: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith("#EXT-X-KEY") && line.includes("URI=")) {
      const rewritten = line.replace(/URI="([^"]+)"/, (_, uri) => {
        const abs = resolveUrl(baseUrl, uri);
        return `URI="${proxyBase}/seg?u=${encodeUrl(abs)}&t=${token}"`;
      });
      result.push(rewritten);
      continue;
    }

    if (line.startsWith("#EXT-X-MAP") && line.includes("URI=")) {
      const rewritten = line.replace(/URI="([^"]+)"/, (_, uri) => {
        const abs = resolveUrl(baseUrl, uri);
        return `URI="${proxyBase}/seg?u=${encodeUrl(abs)}&t=${token}"`;
      });
      result.push(rewritten);
      continue;
    }

    if (!line.startsWith("#") && line.length > 0) {
      const abs = resolveUrl(baseUrl, line);
      result.push(`${proxyBase}/seg?u=${encodeUrl(abs)}&t=${token}`);
      continue;
    }

    result.push(line);
  }

  return result.join("\n");
}

function getProxyBase(req: Request): string {
  const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost";
  const proto = req.get("x-forwarded-proto") ?? req.protocol ?? "http";
  return `${proto}://${host}/api/proxy`;
}

router.get("/proxy/hls/:channelId", async (req: Request, res: Response) => {
  const token = req.query.t as string;
  const channelId = parseInt(req.params.channelId);

  if (!token) return res.status(403).send("#EXTM3U\n# Token richiesto");

  const listId = getTokenListId(token);
  if (listId === null) return res.status(403).send("#EXTM3U\n# Token non valido o scaduto");

  const [membership] = await db
    .select({ channelId: listChannelsTable.channelId })
    .from(listChannelsTable)
    .where(and(eq(listChannelsTable.listId, listId), eq(listChannelsTable.channelId, channelId)));

  if (!membership) return res.status(403).send("#EXTM3U\n# Canale non autorizzato");

  const [channel] = await db.select().from(channelsTable).where(eq(channelsTable.id, channelId));
  if (!channel) return res.status(404).send("# Canale non trovato");

  touchToken(token);

  try {
    const response = await fetch(channel.url, {
      headers: { "User-Agent": "VLC/3.0 LibVLC/3.0", "Accept": "*/*" },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return res.status(502).send(`# Errore upstream: ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (contentType.includes("mpegurl") || contentType.includes("m3u") || channel.url.includes(".m3u8")) {
      const text = await response.text();
      const proxyBase = getProxyBase(req);
      const rewritten = rewriteM3u8(text, channel.url, proxyBase, token);
      res.setHeader("Content-Type", "application/x-mpegURL");
      res.setHeader("Cache-Control", "no-cache");
      return res.send(rewritten);
    }

    res.setHeader("Content-Type", contentType || "video/MP2T");
    res.setHeader("Cache-Control", "no-cache");
    const body = await response.arrayBuffer();
    return res.send(Buffer.from(body));
  } catch (err: any) {
    return res.status(502).send(`# Errore connessione: ${err.message}`);
  }
});

router.get("/proxy/seg", async (req: Request, res: Response) => {
  const token = req.query.t as string;
  const encodedUrl = req.query.u as string;

  if (!token || !encodedUrl) return res.status(400).end();

  const listId = getTokenListId(token);
  if (listId === null) return res.status(403).end();

  touchToken(token);

  let realUrl: string;
  try {
    realUrl = decodeUrl(encodedUrl);
  } catch {
    return res.status(400).end();
  }

  try {
    const response = await fetch(realUrl, {
      headers: { "User-Agent": "VLC/3.0 LibVLC/3.0", "Accept": "*/*" },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) return res.status(502).end();

    const contentType = response.headers.get("content-type") ?? "application/octet-stream";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "no-cache");

    if (contentType.includes("mpegurl") || contentType.includes("m3u")) {
      const text = await response.text();
      const proxyBase = getProxyBase(req);
      const rewritten = rewriteM3u8(text, realUrl, proxyBase, token);
      return res.send(rewritten);
    }

    const body = await response.arrayBuffer();
    return res.send(Buffer.from(body));
  } catch {
    return res.status(502).end();
  }
});

export default router;
