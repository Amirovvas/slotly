import type { RequestHandler } from "express";
import { z } from "zod";
import { currentUser } from "../middlewares/current-user.js";
import { UPLOAD_KINDS, uploadService } from "../services/upload.service.js";
import { sendSuccess } from "../utils/response.js";
import { uuid } from "../validators/common.js";

const uploadQuery = z.object({ kind: z.enum(UPLOAD_KINDS), targetId: uuid.optional() });
const imageParams = z.object({ id: uuid });

export const uploadController = {
  upload: (async (req, res) => {
    const { kind, targetId } = uploadQuery.parse(req.query);
    sendSuccess(res, await uploadService.upload(currentUser(req), kind, targetId, req.body), "File uploaded", 201);
  }) satisfies RequestHandler,

  image: (async (req, res) => {
    const { id } = imageParams.parse(req.params);
    const image = await uploadService.get(id);
    res.set({
      "Content-Type": image.mimeType,
      "Content-Length": String(image.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    res.send(image.data);
  }) satisfies RequestHandler,
};
