import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import statusRouter from "./status";
import listsRouter from "./lists";
import channelsRouter from "./channels";
import vodRouter from "./vod";
import connectionsRouter from "./connections";
import playlistRouter from "./playlist";
import m3uRouter from "./m3u";
import backupRouter from "./backup";
import importRouter from "./import";
import proxyRouter from "./proxy";
import type { Request, Response, NextFunction } from "express";

const router: IRouter = Router();

router.use(healthRouter);

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const publicPaths = ["/auth/login", "/auth/me", "/auth/logout", "/status", "/m/", "/proxy/"];
  const isPublic = publicPaths.some((p) => req.path.startsWith(p));
  if (isPublic) return next();
  if (!(req.session as any)?.authenticated) {
    return res.status(401).json({ error: "Non autenticato" });
  }
  next();
};

router.use(requireAuth);
router.use(authRouter);
router.use(statusRouter);
router.use(listsRouter);
router.use(channelsRouter);
router.use(vodRouter);
router.use(connectionsRouter);
router.use(playlistRouter);
router.use(m3uRouter);
router.use(backupRouter);
router.use(importRouter);
router.use(proxyRouter);

export default router;
