import { pgTable, serial, text, boolean, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const listsTable = pgTable("lists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  maxConnections: integer("max_connections"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertListSchema = createInsertSchema(listsTable).omit({ id: true, createdAt: true });
export type InsertList = z.infer<typeof insertListSchema>;
export type List = typeof listsTable.$inferSelect;

export const listChannelsTable = pgTable("list_channels", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").notNull().references(() => listsTable.id, { onDelete: "cascade" }),
  channelId: integer("channel_id").notNull(),
  order: integer("order").notNull().default(0),
});

export type ListChannel = typeof listChannelsTable.$inferSelect;
