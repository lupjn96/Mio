import { randomUUID } from "crypto";

interface ActiveToken {
  listId: number;
  token: string;
  createdAt: number;
  lastSeen: number;      // any proxy request
  lastSegment: number;   // last /proxy/seg request (= actually watching)
}

// Token lifetime: 4 hours of total inactivity (covers full IPTV session)
const TOKEN_TIMEOUT_MS = 4 * 60 * 60 * 1000;

// "Currently streaming" window: segment fetched in last 30s
const STREAMING_WINDOW_MS = 30_000;

const tokens = new Map<string, ActiveToken>();

function cleanup() {
  const now = Date.now();
  for (const [t, entry] of tokens.entries()) {
    if (now - entry.lastSeen > TOKEN_TIMEOUT_MS) tokens.delete(t);
  }
}

export function registerToken(listId: number): string {
  cleanup();
  const token = randomUUID();
  const now = Date.now();
  tokens.set(token, { listId, token, createdAt: now, lastSeen: now, lastSegment: 0 });
  return token;
}

export function touchToken(token: string): boolean {
  const entry = tokens.get(token);
  if (!entry) return false;
  entry.lastSeen = Date.now();
  return true;
}

export function touchSegment(token: string): boolean {
  const entry = tokens.get(token);
  if (!entry) return false;
  const now = Date.now();
  entry.lastSeen = now;
  entry.lastSegment = now;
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

export function revokeListTokens(listId: number) {
  for (const [token, entry] of tokens.entries()) {
    if (entry.listId === listId) tokens.delete(token);
  }
}

// Count tokens that are currently streaming (segment in last 30s)
export function getActiveCount(listId: number): number {
  cleanup();
  const now = Date.now();
  let count = 0;
  for (const entry of tokens.values()) {
    if (entry.listId === listId && (now - entry.lastSegment) < STREAMING_WINDOW_MS) count++;
  }
  return count;
}

export function getActiveCountAll(): Map<number, number> {
  cleanup();
  const now = Date.now();
  const counts = new Map<number, number>();
  for (const entry of tokens.values()) {
    if ((now - entry.lastSegment) < STREAMING_WINDOW_MS) {
      counts.set(entry.listId, (counts.get(entry.listId) ?? 0) + 1);
    }
  }
  return counts;
}

// Count total tokens (has loaded M3U, may or may not be watching)
export function getTokenCount(listId: number): number {
  cleanup();
  let count = 0;
  for (const entry of tokens.values()) {
    if (entry.listId === listId) count++;
  }
  return count;
}
