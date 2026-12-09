import { transaction } from "../config/db.js";
import { businessRepository } from "../repositories/business.repository.js";
import { employeeRepository, serviceRepository } from "../repositories/catalog.repository.js";
import { imageRepository } from "../repositories/image.repository.js";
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
const MAX_BYTES: Record<UploadKind, number> = {
  "business-cover": 5 * MB,
  "business-logo": 5 * MB,
  "service-image": 5 * MB,
  "specialist-photo": 5 * MB,
  avatar: 2 * MB,
};

const IMAGE_PATH = "/api/v1/images/";
const IMAGE_URL_RE = /^\/api\/v1\/images\/([0-9a-f-]{36})$/i;

export const imageUrl = (id: string) => `${IMAGE_PATH}${id}`;

function ownImageId(url: string | null | undefined) {
  return url?.match(IMAGE_URL_RE)?.[1] ?? null;
}

export const uploadService = {
  async upload(user: CurrentUser, kind: UploadKind, targetId: string | undefined, body: unknown) {
    if (!Buffer.isBuffer(body) || body.length === 0) throw AppError.badRequest("Send the image as the request body");

    const maxBytes = MAX_BYTES[kind];
    if (body.length > maxBytes) throw AppError.badRequest(`File is too large (max ${maxBytes / MB} MB)`);
    const type = detectImageType(body);
    if (!type) throw AppError.badRequest("Only JPEG, PNG or WebP images are allowed");

    let ownerId: string;
    let previousUrl: string | null;
    if (kind === "business-cover" || kind === "business-logo") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const business = await businessService.requireExisting(targetId);
      accessService.assertBusinessRole(user, business.id);
      ownerId = business.id;
      previousUrl = kind === "business-cover" ? business.coverUrl : business.logoUrl;
    } else if (kind === "service-image") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const service = await catalogService.requireExisting(targetId);
      accessService.assertBusinessRole(user, service.businessId);
      ownerId = service.businessId;
      previousUrl = service.imageUrl;
    } else if (kind === "specialist-photo") {
      if (!targetId) throw AppError.badRequest("targetId is required");
      const specialist = await specialistService.requireExisting(targetId);
      accessService.assertCanManageSpecialist(user, specialist);
      ownerId = specialist.businessId;
      previousUrl = specialist.photoUrl;
    } else {
      const me = await userRepository.findById(user.id);
      ownerId = user.id;
      previousUrl = me?.avatarUrl ?? null;
    }

    const url = await transaction(async (tx) => {
      const url = imageUrl(await imageRepository.create({ ownerId, mimeType: type.mime, data: body }, tx));
      if (kind === "business-cover") await businessRepository.update(targetId!, { coverUrl: url }, tx);
      else if (kind === "business-logo") await businessRepository.update(targetId!, { logoUrl: url }, tx);
      else if (kind === "service-image") await serviceRepository.update(targetId!, { imageUrl: url }, tx);
      else if (kind === "specialist-photo") await employeeRepository.update(targetId!, { photoUrl: url }, tx);
      else await userRepository.update(user.id, { avatarUrl: url }, tx);

      const oldId = ownImageId(previousUrl);
      if (oldId) await imageRepository.remove(oldId, tx);
      return url;
    });

    return { url, kind };
  },

  async get(id: string) {
    const image = await imageRepository.findById(id);
    if (!image) throw AppError.notFound("Image not found");
    return image;
  },
};
