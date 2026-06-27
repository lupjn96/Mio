import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const connectionsTable = pgTable("connections", {
  id: serial("id").primaryKey(),
  listId: integer("list_id"),
  listName: text("list_name"),
  ip: text("ip").notNull(),
  connectedAt: timestamp("connected_at").notNull().defaultNow(),
  disconnectedAt: timestamp("disconnected_at"),
  status: text("status").notNull().default("connected"),
});

export type Connection = typeof connectionsTable.$inferSelect;
