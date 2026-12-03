import { randomUUID } from "node:crypto";
import { logger } from "../config/logger.js";
import { supabaseAdmin } from "../config/supabase.js";
import { businessRepository } from "../repositories/business.repository.js";
import { employeeRepository, serviceRepository } from "../repositories/catalog.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { detectImageType } from "../utils/image.js";
import { accessService } from "./access.service.js";
import { businessService } from "./business.service.js";
import { catalogService, specialistService } from "./catalog.service.js";

export const UPLOAD_KINDS = ["business-cover", "business-logo", "service-image", "specialist-photo", "avatar"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

const MB = 1024 * 1024;

const config: Record<UploadKind, { bucket: string; maxBytes: number }> = {
  "business-cover": { bucket: "business-images", maxBytes: 5 * MB },
  "business-logo": { bucket: "business-images", maxBytes: 5 * MB },
  "service-image": { bucket: "service-images", maxBytes: 5 * MB },
  "specialist-photo": { bucket: "specialist-images", maxBytes: 5 * MB },
  avatar: { bucket: "avatars", maxBytes: 2 * MB },
};

/** Object path inside our bucket if `url` points to it (used to delete the replaced file). */
function ownObjectPath(url: string | null | undefined, bucket: string) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

/**
 * Image uploads: the API checks permissions, validates the real file type and
 * size, stores the file under a unique name with the secret key (bypasses RLS)
 * and saves the public URL on the entity. Clients can't write to Storage directly.
 */
export const uploadService = {
  async upload(user: CurrentUser, kind: UploadKind, targetId: string | undefined, body: unknown) {
    if (!supabaseAdmin) throw new AppError(503, "File uploads are not configured");
    if (!Buffer.isBuffer(body) || body.length === 0) throw AppError.badRequest("Send the image as the request body");

    const { bucket, maxBytes } = config[kind];
    if (body.length > maxBytes) throw AppError.badRequest(`File is too large (max ${maxBytes / MB} MB)`);
    const type = detectImageType(body);
    if (!type) throw AppError.badRequest("Only JPEG, PNG or WebP images are allowed");

    // 1) Permission check + current URL (to clean up the replaced file).
    let ownerKey: string;
    let previousUrl: string | null;
    if (kind === "business-cover" || kind === "business-logo") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const business = await businessService.requireExisting(targetId);
      accessService.assertBusinessRole(user, business.id);
      ownerKey = business.id;
      previousUrl = kind === "business-cover" ? business.coverUrl : business.logoUrl;
    } else if (kind === "service-image") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const service = await catalogService.requireExisting(targetId);
      accessService.assertBusinessRole(user, service.businessId);
      ownerKey = service.businessId;
      previousUrl = service.imageUrl;
    } else if (kind === "specialist-photo") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const specialist = await specialistService.requireExisting(targetId);
      accessService.assertCanManageSpecialist(user, specialist);
      ownerKey = specialist.businessId;
      previousUrl = specialist.photoUrl;
    } else {
      // Avatar: always the caller's own profile — targetId is ignored.
      const me = await userRepository.findById(user.id);
      ownerKey = user.id;
      previousUrl = me?.avatarUrl ?? null;
    }

    // 2) Store under a unique, non-guessable name.
    const path = `${ownerKey}/${randomUUID()}.${type.ext}`;
    const storage = supabaseAdmin.storage.from(bucket);
    const { error } = await storage.upload(path, body, { contentType: type.mime, upsert: false, cacheControl: "31536000" });
    if (error) {
      logger.error({ err: error, bucket }, "Storage upload failed");
      throw new AppError(502, "Could not store the file");
    }
    const url = storage.getPublicUrl(path).data.publicUrl;

    // 3) Save the URL on the entity; roll back the file if that fails.
    try {
      if (kind === "business-cover") await businessRepository.update(targetId!, { coverUrl: url });
      else if (kind === "business-logo") await businessRepository.update(targetId!, { logoUrl: url });
      else if (kind === "service-image") await serviceRepository.update(targetId!, { imageUrl: url });
      else if (kind === "specialist-photo") await employeeRepository.update(targetId!, { photoUrl: url });
      else await userRepository.update(user.id, { avatarUrl: url });
    } catch (err) {
      await storage.remove([path]).catch(() => undefined);
      throw err;
    }

    // 4) Best-effort cleanup of the replaced file (only if it lived in our bucket).
    const oldPath = ownObjectPath(previousUrl, bucket);
    if (oldPath) await storage.remove([oldPath]).catch((err) => logger.warn({ err, oldPath }, "Old file cleanup failed"));

    return { url, kind, bucket };
  },
};
