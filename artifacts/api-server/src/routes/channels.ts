import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { channelsTable } from "@workspace/db";
import { like, or, eq } from "drizzle-orm";

const router = Router();

router.get("/channels", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const group = req.query.group as string | undefined;

    let query = db.select().from(channelsTable);

    if (search && group) {
      const channels = await db
        .select()
        .from(channelsTable)
        .where(
          or(
            like(channelsTable.name, `%${search}%`),
            like(channelsTable.url, `%${search}%`)
          )
        );
      const filtered = channels.filter((c) => !group || c.group === group);
      const groups = [...new Set(channels.map((c) => c.group).filter(Boolean))] as string[];
      return res.json({ channels: filtered, groups, total: filtered.length });
    } else if (search) {
      const channels = await db
        .select()
        .from(channelsTable)
        .where(
          or(
            like(channelsTable.name, `%${search}%`),
            like(channelsTable.url, `%${search}%`)
          )
        );
      const groups = [...new Set(channels.map((c) => c.group).filter(Boolean))] as string[];
      return res.json({ channels, groups, total: channels.length });
    } else if (group) {
      const channels = await db.select().from(channelsTable).where(eq(channelsTable.group, group));
      const allChannels = await db.select().from(channelsTable);
      const groups = [...new Set(allChannels.map((c) => c.group).filter(Boolean))] as string[];
      return res.json({ channels, groups, total: channels.length });
    }

    const channels = await db.select().from(channelsTable);
    const groups = [...new Set(channels.map((c) => c.group).filter(Boolean))] as string[];
    res.json({ channels, groups, total: channels.length });
  } catch {
    res.status(500).json({ error: "Errore interno" });
  }
});

export default router;
