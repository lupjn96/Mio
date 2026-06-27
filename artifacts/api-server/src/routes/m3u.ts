import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable, listsTable, listChannelsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { connectionsTable } from "@workspace/db";
import { getSetting, isBlocked } from "./status";

const router = Router();

function generateM3U(channels: { name: string; url: string; logo?: string | null; group?: string | null }[]): string {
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
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ?? req.socket.remoteAddress ?? "unknown";
    await db.insert(connectionsTable).values({ ip, status: "connected", listName: "main" });
    res.setHeader("Content-Type", "application/x-mpegURL");
    res.send(generateM3U(channels));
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

    const listChannels = await db
      .select({ channelId: listChannelsTable.channelId })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id))
      .orderBy(listChannelsTable.order);

    const channelIds = listChannels.map((r) => r.channelId);
    const channels = channelIds.length > 0
      ? await db.select().from(channelsTable).where(inArray(channelsTable.id, channelIds))
      : [];

    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ?? req.socket.remoteAddress ?? "unknown";
    await db.insert(connectionsTable).values({ ip, listId: id, listName: list.name, status: "connected" });

    res.setHeader("Content-Type", "application/x-mpegURL");
    res.send(generateM3U(channels));
  } catch {
    res.status(500).send("# Errore");
  }
});

export default router;
