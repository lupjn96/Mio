import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { connectionsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { getActiveCountAll } from "../lib/connectionTracker";

const router = Router();

router.get("/connections", async (req: Request, res: Response) => {
  try {
    const conns = await db
      .select()
      .from(connectionsTable)
      .orderBy(desc(connectionsTable.connectedAt))
      .limit(100);

    const activeCounts = getActiveCountAll();

    res.json(
      conns.map((c) => ({
        id: c.id,
        listId: c.listId ?? null,
        listName: c.listName ?? null,
        ip: "Anonimo",
        connectedAt: c.connectedAt.toISOString(),
        disconnectedAt: c.disconnectedAt?.toISOString() ?? null,
        status: c.status,
      }))
    );
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.get("/connections/active", async (req: Request, res: Response) => {
  try {
    const activeCounts = getActiveCountAll();
    const result: Record<number, number> = {};
    for (const [listId, count] of activeCounts.entries()) {
      result[listId] = count;
    }
    res.json(result);
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
