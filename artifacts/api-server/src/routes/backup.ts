import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { listsTable, channelsTable, vodTable, listChannelsTable } from "@workspace/db";

const router = Router();

router.get("/backup", async (req: Request, res: Response) => {
  try {
    const lists = await db.select().from(listsTable);
    const channels = await db.select().from(channelsTable);
    const vod = await db.select().from(vodTable);
    const listChannels = await db.select().from(listChannelsTable);
    res.json({
      lists: lists.map((l) => ({ ...l, expiresAt: l.expiresAt?.toISOString() ?? null, createdAt: l.createdAt.toISOString() })),
      channels,
      vod: vod.map((v) => ({ ...v, createdAt: v.createdAt.toISOString() })),
      listChannels,
    });
  } catch {
    res.status(500).json({ error: "Errore durante il backup" });
  }
});

router.post("/restore", async (req: Request, res: Response) => {
  try {
    const { lists, channels, vod } = req.body;
    if (!lists || !channels || !vod) {
      return res.status(400).json({ error: "Dati backup non validi" });
    }
    // Clear and restore
    await db.delete(listChannelsTable);
    await db.delete(listsTable);
    await db.delete(channelsTable);
    await db.delete(vodTable);

    if (channels.length > 0) {
      await db.insert(channelsTable).values(channels.map((c: any) => ({
        id: c.id,
        name: c.name,
        url: c.url,
        logo: c.logo ?? null,
        group: c.group ?? null,
      })));
    }
    if (lists.length > 0) {
      await db.insert(listsTable).values(lists.map((l: any) => ({
        id: l.id,
        name: l.name,
        enabled: l.enabled ?? true,
        expiresAt: l.expiresAt ? new Date(l.expiresAt) : null,
        createdAt: l.createdAt ? new Date(l.createdAt) : new Date(),
      })));
    }
    if (vod.length > 0) {
      await db.insert(vodTable).values(vod.map((v: any) => ({
        id: v.id,
        type: v.type ?? "movie",
        title: v.title,
        videoUrl: v.videoUrl,
        year: v.year ?? null,
        category: v.category ?? null,
        season: v.season ?? null,
        episode: v.episode ?? null,
        episodeTitle: v.episodeTitle ?? null,
        posterUrl: v.posterUrl ?? null,
        sourceUrl: v.sourceUrl ?? null,
        description: v.description ?? null,
        enabled: v.enabled ?? true,
        createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
      })));
    }

    res.json({ success: true, message: "Ripristino completato" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Errore durante il ripristino" });
  }
});

export default router;
