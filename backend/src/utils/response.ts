import type { Response } from "express";

// Standard success envelope: { success: true, data, message? }
// Contract is mirrored in frontend/src/types/api.ts.
export function sendSuccess<T>(res: Response, data: T, message?: string, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data, ...(message ? { message } : {}) });
}
