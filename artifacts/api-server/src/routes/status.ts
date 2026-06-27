import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

async function getSetting(key: string): Promise<string | null> {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  return rows[0]?.value ?? null;
}

async function setSetting(key: string, value: string): Promise<void> {
  await db
    .insert(settingsTable)
    .values({ key, value })
    .onConflictDoUpdate({ target: settingsTable.key, set: { value } });
}

function isBlocked(toggle: string, expiresAt: string | null): boolean {
  if (toggle === "off") return true;
  if (expiresAt) {
    const exp = new Date(expiresAt);
    if (exp < new Date()) return true;
  }
  return false;
}

router.get("/status", async (req: Request, res: Response) => {
  try {
    const toggle = (await getSetting("toggle")) ?? "on";
    const expiresAt = await getSetting("expires_at");
    res.json({ toggle, expiresAt, blocked: isBlocked(toggle, expiresAt) });
  } catch (err) {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/toggle", async (req: Request, res: Response) => {
  try {
    const current = (await getSetting("toggle")) ?? "on";
    const next = current === "on" ? "off" : "on";
    await setSetting("toggle", next);
    const expiresAt = await getSetting("expires_at");
    res.json({ toggle: next, expiresAt, blocked: isBlocked(next, expiresAt) });
  } catch (err) {
    res.status(500).json({ error: "Errore interno" });
  }
});

router.post("/expiry", async (req: Request, res: Response) => {
  try {
    const { expiresAt } = req.body;
    if (expiresAt) {
      await setSetting("expires_at", expiresAt);
    } else {
      await db.delete(settingsTable).where(eq(settingsTable.key, "expires_at"));
    }
    const toggle = (await getSetting("toggle")) ?? "on";
    const newExpiry = await getSetting("expires_at");
    res.json({ toggle, expiresAt: newExpiry, blocked: isBlocked(toggle, newExpiry) });
  } catch (err) {
    res.status(500).json({ error: "Errore interno" });
  }
});

export { getSetting, setSetting, isBlocked };
export default router;
