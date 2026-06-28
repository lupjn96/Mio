import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { listsTable, listChannelsTable, channelsTable } from "@workspace/db";
import { eq, inArray, and, sql } from "drizzle-orm";
import { getActiveCountAll, revokeListTokens } from "../lib/connectionTracker";

const router = Router();

function listM3uUrl(req: Request, id: number): string {
  const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost";
  const proto = req.get("x-forwarded-proto") ?? req.protocol ?? "http";
  return `${proto}://${host}/api/m/${id}.m3u8`;
}

function listToResponse(list: typeof listsTable.$inferSelect, channelCount: number, req: Request, activeConnections?: number) {
  return {
    id: list.id,
    name: list.name,
    enabled: list.enabled,
    expiresAt: list.expiresAt?.toISOString() ?? null,
    maxConnections: list.maxConnections ?? null,
    activeConnections: activeConnections ?? 0,
    createdAt: list.createdAt.toISOString(),
    channelCount,
    m3uUrl: listM3uUrl(req, list.id),
  };
}

router.get("/lists/summary", async (req: Request, res: Response) => {
  try {
    const lists = await db.select().from(listsTable);
    const active = lists.filter((l) => l.enabled).length;
    const disabled = lists.filter((l) => !l.enabled).length;
    const channelRows = await db.select().from(listChannelsTable);
    res.json({ total: lists.length, active, disabled, totalChannels: channelRows.length });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.get("/lists", async (req: Request, res: Response) => {
  try {
    const lists = await db.select().from(listsTable).orderBy(listsTable.createdAt);
    const channelCounts = await db
      .select({ listId: listChannelsTable.listId, count: sql<number>`count(*)::int` })
      .from(listChannelsTable)
      .groupBy(listChannelsTable.listId);
    const countMap = Object.fromEntries(channelCounts.map((r) => [r.listId, r.count]));
    const activeCounts = getActiveCountAll();
    res.json(
      lists.map((l) =>
        listToResponse(l, countMap[l.id] ?? 0, req, activeCounts.get(l.id) ?? 0)
      )
    );
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/lists", async (req: Request, res: Response) => {
  try {
    const { name, maxConnections } = req.body;
    if (!name) return res.status(400).json({ error: "Nome obbligatorio" });
    const [list] = await db.insert(listsTable).values({
      name,
      maxConnections: maxConnections ?? null,
    }).returning();
    res.status(201).json(listToResponse(list, 0, req));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.get("/lists/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [list] = await db.select().from(listsTable).where(eq(listsTable.id, id));
    if (!list) return res.status(404).json({ error: "Lista non trovata" });

    const listChannels = await db
      .select({ channelId: listChannelsTable.channelId })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id))
      .orderBy(listChannelsTable.order);

    const channelIds = listChannels.map((r) => r.channelId);
    const channels = channelIds.length > 0
      ? await db.select().from(channelsTable).where(inArray(channelsTable.id, channelIds))
      : [];

    const channelMap = Object.fromEntries(channels.map((c) => [c.id, c]));
    const orderedChannels = channelIds.map((cid) => channelMap[cid]).filter(Boolean);

    res.json({
      id: list.id,
      name: list.name,
      enabled: list.enabled,
      expiresAt: list.expiresAt?.toISOString() ?? null,
      maxConnections: list.maxConnections ?? null,
      createdAt: list.createdAt.toISOString(),
      m3uUrl: listM3uUrl(req, list.id),
      channels: orderedChannels.map((c) => ({
        id: c.id, name: c.name, url: c.url, logo: c.logo ?? null, group: c.group ?? null,
      })),
    });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.put("/lists/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { name, enabled, maxConnections } = req.body;
    const updates: Partial<{ name: string; enabled: boolean; maxConnections: number | null }> = {};
    if (name !== undefined) updates.name = name;
    if (enabled !== undefined) updates.enabled = enabled;
    if (maxConnections !== undefined) updates.maxConnections = maxConnections === 0 ? null : maxConnections;
    const [list] = await db.update(listsTable).set(updates).where(eq(listsTable.id, id)).returning();
    if (!list) return res.status(404).json({ error: "Lista non trovata" });
    if (updates.enabled === false) revokeListTokens(id);
    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id));
    const activeCounts = getActiveCountAll();
    res.json(listToResponse(list, countRow?.count ?? 0, req, activeCounts.get(id) ?? 0));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.delete("/lists/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(listsTable).where(eq(listsTable.id, id));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/lists/:id/channels", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { channelIds } = req.body;
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return res.status(400).json({ error: "channelIds obbligatori" });
    }
    const existing = await db
      .select({ channelId: listChannelsTable.channelId })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id));
    const existingIds = new Set(existing.map((r) => r.channelId));
    const toAdd = (channelIds as number[]).filter((cid) => !existingIds.has(cid));
    if (toAdd.length > 0) {
      const maxOrder = existing.length;
      await db.insert(listChannelsTable).values(
        toAdd.map((cid, i) => ({ listId: id, channelId: cid, order: maxOrder + i }))
      );
    }
    const [list] = await db.select().from(listsTable).where(eq(listsTable.id, id));
    if (!list) return res.status(404).json({ error: "Lista non trovata" });
    const listChannels = await db
      .select({ channelId: listChannelsTable.channelId })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id))
      .orderBy(listChannelsTable.order);
    const cids = listChannels.map((r) => r.channelId);
    const channels = cids.length > 0 ? await db.select().from(channelsTable).where(inArray(channelsTable.id, cids)) : [];
    const channelMap = Object.fromEntries(channels.map((c) => [c.id, c]));
    res.json({
      id: list.id, name: list.name, enabled: list.enabled,
      expiresAt: list.expiresAt?.toISOString() ?? null,
      maxConnections: list.maxConnections ?? null,
      createdAt: list.createdAt.toISOString(),
      m3uUrl: listM3uUrl(req, list.id),
      channels: cids.map((cid) => channelMap[cid]).filter(Boolean).map((c) => ({
        id: c.id, name: c.name, url: c.url, logo: c.logo ?? null, group: c.group ?? null,
      })),
    });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.delete("/lists/:id/channels/:channelId", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const channelId = parseInt(req.params.channelId);
    await db.delete(listChannelsTable)
      .where(and(eq(listChannelsTable.listId, id), eq(listChannelsTable.channelId, channelId)));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/lists/:id/expiry", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { expiresAt } = req.body;
    const [list] = await db.update(listsTable)
      .set({ expiresAt: expiresAt ? new Date(expiresAt) : null })
      .where(eq(listsTable.id, id))
      .returning();
    if (!list) return res.status(404).json({ error: "Lista non trovata" });
    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(listChannelsTable)
      .where(eq(listChannelsTable.listId, id));
    res.json(listToResponse(list, countRow?.count ?? 0, req));
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
