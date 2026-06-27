import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { vodTable } from "@workspace/db";
import { eq, like, or, and } from "drizzle-orm";

const router = Router();

function formatVod(v: any) {
  return {
    id: v.id,
    type: v.type,
    title: v.title,
    year: v.year ?? null,
    category: v.category ?? null,
    season: v.season ?? null,
    episode: v.episode ?? null,
    episodeTitle: v.episodeTitle ?? null,
    posterUrl: v.posterUrl ?? null,
    sourceUrl: v.sourceUrl ?? null,
    videoUrl: v.videoUrl,
    description: v.description ?? null,
    enabled: v.enabled,
    createdAt: v.createdAt.toISOString(),
  };
}

router.get("/vod", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;
    const type = req.query.type as string | undefined;

    let items = await db.select().from(vodTable).orderBy(vodTable.createdAt);

    if (search) {
      const s = search.toLowerCase();
      items = items.filter(
        (v) => v.title.toLowerCase().includes(s) || (v.category ?? "").toLowerCase().includes(s)
      );
    }
    if (category) items = items.filter((v) => v.category === category);
    if (type) items = items.filter((v) => v.type === type);

    res.json(items.map(formatVod));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/vod", async (req: Request, res: Response) => {
  try {
    const { type, title, videoUrl, year, category, season, episode, episodeTitle, posterUrl, sourceUrl, description, enabled } = req.body;
    if (!title || !videoUrl) return res.status(400).json({ error: "Titolo e URL video obbligatori" });
    const [item] = await db.insert(vodTable).values({
      type: type ?? "movie",
      title,
      videoUrl,
      year: year ?? null,
      category: category ?? null,
      season: season ?? null,
      episode: episode ?? null,
      episodeTitle: episodeTitle ?? null,
      posterUrl: posterUrl ?? null,
      sourceUrl: sourceUrl ?? null,
      description: description ?? null,
      enabled: enabled ?? true,
    }).returning();
    res.status(201).json(formatVod(item));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.put("/vod/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const updates = { ...req.body };
    const [item] = await db.update(vodTable).set(updates).where(eq(vodTable.id, id)).returning();
    if (!item) return res.status(404).json({ error: "Contenuto non trovato" });
    res.json(formatVod(item));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.delete("/vod/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(vodTable).where(eq(vodTable.id, id));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
