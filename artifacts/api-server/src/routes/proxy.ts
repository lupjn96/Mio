import { Router } from "express";
import type { Request, Response } from "express";
import { Readable } from "stream";
import { db } from "@workspace/db";
import { channelsTable, listChannelsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { touchToken, touchSegment, getTokenListId } from "../lib/connectionTracker";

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
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#EXT-X-KEY") && trimmed.includes("URI=")) {
      result.push(trimmed.replace(/URI="([^"]+)"/, (_, uri) =>
        `URI="${proxyBase}/seg?u=${encodeUrl(resolveUrl(baseUrl, uri))}&t=${token}"`));
      continue;
    }
    if (trimmed.startsWith("#EXT-X-MAP") && trimmed.includes("URI=")) {
      result.push(trimmed.replace(/URI="([^"]+)"/, (_, uri) =>
        `URI="${proxyBase}/seg?u=${encodeUrl(resolveUrl(baseUrl, uri))}&t=${token}"`));
      continue;
    }
    if (!trimmed.startsWith("#") && trimmed.length > 0) {
      result.push(`${proxyBase}/seg?u=${encodeUrl(resolveUrl(baseUrl, trimmed))}&t=${token}`);
      continue;
    }
    result.push(line);
  }
  return result.join("\n");
}

function getProxyBase(req: Request): string {
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}/api/proxy`;
  }
  const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost";
  const proto = req.get("x-forwarded-proto") ?? req.protocol ?? "http";
  return `${proto}://${host}/api/proxy`;
}

function isM3u8(url: string, contentType: string): boolean {
  return contentType.includes("mpegurl") || contentType.includes("m3u") ||
    url.includes(".m3u8") || url.includes(".m3u");
}

async function proxyStream(realUrl: string, req: Request, res: Response, token: string, isHls: boolean) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  // Clean up on client disconnect
  req.on("close", () => controller.abort());

  try {
    const response = await fetch(realUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
        "Accept": "*/*",
        "Accept-Encoding": "identity",
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (!res.headersSent) res.status(502).end();
      return;
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (isM3u8(realUrl, contentType)) {
      const text = await response.text();
      const proxyBase = getProxyBase(req);
      const rewritten = rewriteM3u8(text, realUrl, proxyBase, token);
      if (!res.headersSent) {
        res.setHeader("Content-Type", "application/x-mpegURL");
        res.setHeader("Cache-Control", "no-cache, no-store");
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.send(rewritten);
      }
      return;
    }

    // Stream binary data (TS segments, direct streams) without buffering
    if (!res.headersSent) {
      res.setHeader("Content-Type", contentType || "video/MP2T");
      res.setHeader("Cache-Control", "no-cache, no-store");
      res.setHeader("Access-Control-Allow-Origin", "*");
      const cl = response.headers.get("content-length");
      if (cl) res.setHeader("Content-Length", cl);
    }

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as any);
      nodeStream.pipe(res);
      await new Promise<void>((resolve, reject) => {
        nodeStream.on("end", resolve);
        nodeStream.on("error", reject);
        res.on("close", () => { nodeStream.destroy(); resolve(); });
      });
    } else {
      res.end();
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (!res.headersSent) {
      if (err.name === "AbortError") res.status(504).end();
      else res.status(502).end();
    }
  }
}

// GET /api/proxy/hls/:channelId?t=TOKEN
router.get("/proxy/hls/:channelId", async (req: Request, res: Response) => {
  const token = req.query.t as string;
  const channelId = parseInt(req.params.channelId);

  if (!token) { res.status(403).send("#EXTM3U\n# Token richiesto"); return; }

  const listId = getTokenListId(token);
  if (listId === null) { res.status(403).send("#EXTM3U\n# Token scaduto — ricarica la playlist"); return; }

  const [membership] = await db
    .select({ channelId: listChannelsTable.channelId })
    .from(listChannelsTable)
    .where(and(eq(listChannelsTable.listId, listId), eq(listChannelsTable.channelId, channelId)));

  if (!membership) { res.status(403).send("#EXTM3U\n# Canale non autorizzato"); return; }

  const [channel] = await db.select().from(channelsTable).where(eq(channelsTable.id, channelId));
  if (!channel) { res.status(404).send("# Canale non trovato"); return; }

  touchToken(token);
  touchSegment(token); // mark as actively streaming from first channel request

  await proxyStream(channel.url, req, res, token, true);
});

// GET /api/proxy/seg?u=BASE64_URL&t=TOKEN
router.get("/proxy/seg", async (req: Request, res: Response) => {
  const token = req.query.t as string;
  const encodedUrl = req.query.u as string;

  if (!token || !encodedUrl) { res.status(400).end(); return; }
  if (getTokenListId(token) === null) { res.status(403).end(); return; }

  touchSegment(token);

  let realUrl: string;
  try { realUrl = decodeUrl(encodedUrl); }
  catch { res.status(400).end(); return; }

  await proxyStream(realUrl, req, res, token, false);
});

export default router;
