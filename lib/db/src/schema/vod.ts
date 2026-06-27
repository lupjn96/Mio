import { pgTable, serial, text, boolean, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const vodTable = pgTable("vod", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("movie"),
  title: text("title").notNull(),
  year: integer("year"),
  category: text("category"),
  season: integer("season"),
  episode: integer("episode"),
  episodeTitle: text("episode_title"),
  posterUrl: text("poster_url"),
  sourceUrl: text("source_url"),
  videoUrl: text("video_url").notNull(),
  description: text("description"),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertVodSchema = createInsertSchema(vodTable).omit({ id: true, createdAt: true });
export type InsertVod = z.infer<typeof insertVodSchema>;
export type Vod = typeof vodTable.$inferSelect;
