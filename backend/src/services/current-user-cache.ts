import type { CurrentUser } from "../types/auth.js";

const TTL_MS = 15_000;
const MAX_ENTRIES = 5_000;

const entries = new Map<string, { user: CurrentUser; expiresAt: number }>();

export function getCachedCurrentUser(userId: string, now = Date.now()): CurrentUser | undefined {
  const hit = entries.get(userId);
  if (!hit) return undefined;
  if (hit.expiresAt <= now) {
    entries.delete(userId);
    return undefined;
  }
  return hit.user;
}

export function cacheCurrentUser(user: CurrentUser, now = Date.now()) {
  if (entries.size >= MAX_ENTRIES) entries.clear();
  entries.set(user.id, { user, expiresAt: now + TTL_MS });
}

export function invalidateCurrentUser(userId: string) {
  entries.delete(userId);
}

export function clearCurrentUserCache() {
  entries.clear();
}
