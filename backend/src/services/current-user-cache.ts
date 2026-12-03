import type { CurrentUser } from "../types/auth.js";

/**
 * Short-lived in-process cache of the signed-in user (profile + roles + memberships),
 * keyed by Supabase user id. Every authenticated request used to re-read this from the
 * database — one full round trip to the remote DB before any real work.
 *
 * Safety: entries live only TTL_MS. Every code path that changes a user's roles,
 * memberships or name calls `invalidateCurrentUser` after its transaction commits,
 * so new permissions apply immediately. (There is no revocation path today; if one is
 * added it must invalidate too — otherwise the old rights would linger up to TTL_MS.)
 */
const TTL_MS = 15_000;
const MAX_ENTRIES = 5_000;

const entries = new Map<string, { user: CurrentUser; expiresAt: number }>();

export function getCachedCurrentUser(supabaseUserId: string, now = Date.now()): CurrentUser | undefined {
  const hit = entries.get(supabaseUserId);
  if (!hit) return undefined;
  if (hit.expiresAt <= now) {
    entries.delete(supabaseUserId);
    return undefined;
  }
  return hit.user;
}

export function cacheCurrentUser(user: CurrentUser, now = Date.now()) {
  if (entries.size >= MAX_ENTRIES) entries.clear(); // crude bound; TTL keeps it small anyway
  entries.set(user.supabaseUserId, { user, expiresAt: now + TTL_MS });
}

/** Drop a user by our user id (after granting roles/memberships or editing the profile). */
export function invalidateCurrentUser(userId: string) {
  for (const [key, value] of entries) if (value.user.id === userId) entries.delete(key);
}

/** Tests only. */
export function clearCurrentUserCache() {
  entries.clear();
}
