import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/playlist", async (req: Request, res: Response) => {
  try {
    const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(channelsTable);
    const host = `${req.protocol}://${req.get("host")}`;
    const url = `${host}/api/m/main.m3u8`;
    res.json({ url, totalChannels: row?.count ?? 0 });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
