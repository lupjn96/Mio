import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { connectionsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/connections", async (req: Request, res: Response) => {
  try {
    const conns = await db
      .select()
      .from(connectionsTable)
      .orderBy(desc(connectionsTable.connectedAt))
      .limit(100);
    res.json(
      conns.map((c) => ({
        id: c.id,
        listId: c.listId ?? null,
        listName: c.listName ?? null,
        ip: c.ip,
        connectedAt: c.connectedAt.toISOString(),
        disconnectedAt: c.disconnectedAt?.toISOString() ?? null,
        status: c.status,
      }))
    );
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
