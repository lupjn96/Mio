import { randomUUID } from "crypto";

interface ActiveToken {
  listId: number;
  token: string;
  lastSeen: number;
}

const TIMEOUT_MS = 90_000; // 90 seconds of inactivity = disconnected
const tokens = new Map<string, ActiveToken>();

function cleanup() {
  const now = Date.now();
  for (const [t, entry] of tokens.entries()) {
    if (now - entry.lastSeen > TIMEOUT_MS) tokens.delete(t);
  }
}

export function getActiveCount(listId: number): number {
  cleanup();
  let count = 0;
  for (const entry of tokens.values()) {
    if (entry.listId === listId) count++;
  }
  return count;
}

export function registerToken(listId: number): string {
  cleanup();
  const token = randomUUID();
  tokens.set(token, { listId, token, lastSeen: Date.now() });
  return token;
}

export function touchToken(token: string): boolean {
  const entry = tokens.get(token);
  if (!entry) return false;
  entry.lastSeen = Date.now();
  return true;
}

export function getTokenListId(token: string): number | null {
  cleanup();
  const entry = tokens.get(token);
  if (!entry) return null;
  return entry.listId;
}

export function revokeToken(token: string) {
  tokens.delete(token);
}

export function getActiveCountAll(): Map<number, number> {
  cleanup();
  const counts = new Map<number, number>();
  for (const entry of tokens.values()) {
    counts.set(entry.listId, (counts.get(entry.listId) ?? 0) + 1);
  }
  return counts;
}
