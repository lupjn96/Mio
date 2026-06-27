import { Router } from "express";
import type { Request, Response } from "express";

const router = Router();

const PASSWORD = process.env.ADMIN_PASSWORD || "admin";

router.post("/auth/login", (req: Request, res: Response) => {
  const { password } = req.body;
  if (password === PASSWORD) {
    (req.session as any).authenticated = true;
    res.json({ authenticated: true });
  } else {
    res.status(401).json({ error: "Password errata" });
  }
});

router.get("/auth/me", (req: Request, res: Response) => {
  const authenticated = !!(req.session as any).authenticated;
  res.json({ authenticated });
});

router.post("/auth/logout", (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.json({ authenticated: false });
  });
});

export default router;
