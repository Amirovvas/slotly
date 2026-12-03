import type { RequestHandler } from "express";
import { z } from "zod";
import { currentUser } from "../middlewares/current-user.js";
import { UPLOAD_KINDS, uploadService } from "../services/upload.service.js";
import { sendSuccess } from "../utils/response.js";
import { uuid } from "../validators/common.js";

const uploadQuery = z.object({ kind: z.enum(UPLOAD_KINDS), targetId: uuid.optional() });

export const uploadController = {
  /** POST /uploads?kind=…&targetId=… with the raw image as the body. */
  upload: (async (req, res) => {
    const { kind, targetId } = uploadQuery.parse(req.query);
    sendSuccess(res, await uploadService.upload(currentUser(req), kind, targetId, req.body), "File uploaded", 201);
  }) satisfies RequestHandler,
};
