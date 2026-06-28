import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable, listsTable, listChannelsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { connectionsTable } from "@workspace/db";
import { getSetting, isBlocked } from "./status";
import { registerToken, getActiveCount } from "../lib/connectionTracker";

const router = Router();

function getBaseUrl(req: Request): string {
  // Use Replit's public domain if available (most reliable in Replit env)
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost";
  const proto = req.get("x-forwarded-proto") ?? req.protocol ?? "http";
  return `${proto}://${host}`;
}

function generateM3U(
  channels: { id: number; name: string; logo?: string | null; group?: string | null }[],
  baseUrl: string,
  token: string
): string {
  const lines = ["#EXTM3U"];
  for (const ch of channels) {
    const tvgLogo = ch.logo ? ` tvg-logo="${ch.logo}"` : "";
    const groupTitle = ch.group ? ` group-title="${ch.group}"` : "";
    lines.push(`#EXTINF:-1${tvgLogo}${groupTitle},${ch.name}`);
    lines.push(`${baseUrl}/api/proxy/hls/${ch.id}?t=${token}`);
  }
  return lines.join("\n");
}

function generateMainM3U(
  channels: { name: string; url: string; logo?: string | null; group?: string | null }[]
): string {
  const lines = ["#EXTM3U"];
  for (const ch of channels) {
    const tvgLogo = ch.logo ? ` tvg-logo="${ch.logo}"` : "";
    const groupTitle = ch.group ? ` group-title="${ch.group}"` : "";
    lines.push(`#EXTINF:-1${tvgLogo}${groupTitle},${ch.name}`);
    lines.push(ch.url);
  }
  return lines.join("\n");
}

router.get("/m/main.m3u8", async (req: Request, res: Response) => {
  try {
    const toggle = (await getSetting("toggle")) ?? "on";
    const expiresAt = await getSetting("expires_at");
    if (isBlocked(toggle, expiresAt)) {
      return res.status(403).send("#EXTM3U\n# BLOCCATO");
    }
    const channels = await db.select().from(channelsTable);
    await db.insert(connectionsTable).values({ ip: null, status: "connected", listName: "main" });
    res.setHeader("Content-Type", "application/x-mpegURL");
    res.setHeader("Cache-Control", "no-cache");
    res.send(generateMainM3U(channels));
  } catch {
    res.status(500).send("# Errore");
  }
});

router.get("/m/:id.m3u8", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const toggle = (await getSetting("toggle")) ?? "on";
    const expiresAt = await getSetting("expires_at");
    if (isBlocked(toggle, expiresAt)) {
      return res.status(403).send("#EXTM3U\n# BLOCCATO");
    }

    const [list] = await db.select().from(listsTable).where(eq(listsTable.id, id));
    if (!list || !list.enabled) {
      return res.status(404).send("#EXTM3U\n# Lista non trovata o disabilitata");
    }

    if (list.expiresAt && list.expiresAt < new Date()) {
      return res.status(403).send("#EXTM3U\n# Scaduta");
    }

    if (list.maxConnections && list.maxConnections > 0) {
      const active = getActiveCount(id);
      if (active >= list.maxConnections) {
        await db.insert(connectionsTable).values({ ip: null, listId: id, listName: list.name, status: "blocked" });
        return res.status(429).send(`#EXTM3U\n# Limite connessioni raggiunto (${list.maxConnections}/${list.maxConnections})`);
      }
    }

    const listChannels = await db
      .select({ channelId: listChannelsTable.channelId })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id))
      .orderBy(listChannelsTable.order);

    const channelIds = listChannels.map((r) => r.channelId);
    const channels = channelIds.length > 0
      ? await db.select().from(channelsTable).where(inArray(channelsTable.id, channelIds))
      : [];

    const token = registerToken(id);
    await db.insert(connectionsTable).values({ ip: null, listId: id, listName: list.name, status: "connected" });

    const baseUrl = getBaseUrl(req);
    res.setHeader("Content-Type", "application/x-mpegURL");
    res.setHeader("Cache-Control", "no-cache");
    res.send(generateM3U(channels, baseUrl, token));
  } catch {
    res.status(500).send("# Errore");
  }
});

export default router;
