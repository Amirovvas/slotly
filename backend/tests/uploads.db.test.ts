import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Real Supabase Storage + DB: upload an avatar, check it is publicly served,
 * replace it (old file removed), reject a forged file and a foreign business.
 * Runs only with RUN_DB_TESTS=true. Cleans up files and rows.
 */
const enabled = process.env.RUN_DB_TESTS === "true";

// 1×1 transparent PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

describe.skipIf(!enabled)("uploads (real Storage)", async () => {
  const { prisma } = await import("../src/config/prisma.js");
  const { supabaseAdmin } = await import("../src/config/supabase.js");
  const { userService } = await import("../src/services/user.service.js");
  const { uploadService } = await import("../src/services/upload.service.js");

  let user: Awaited<ReturnType<typeof userService.syncFromIdentity>>;

  beforeAll(async () => {
    user = await userService.syncFromIdentity({ supabaseUserId: randomUUID(), email: `upload-${randomUUID().slice(0, 8)}@test.invalid`, fullName: "Upload Test" });
  });

  afterAll(async () => {
    const { data } = await supabaseAdmin!.storage.from("avatars").list(user.id);
    if (data?.length) await supabaseAdmin!.storage.from("avatars").remove(data.map((f) => `${user.id}/${f.name}`));
    await prisma.user.deleteMany({ where: { id: user.id } });
    await prisma.$disconnect();
  });

  it("uploads an avatar, saves the public URL and serves it", async () => {
    const { url } = await uploadService.upload(user, "avatar", undefined, PNG);
    expect(url).toContain(`/storage/v1/object/public/avatars/${user.id}/`);
    const saved = await prisma.user.findUnique({ where: { id: user.id } });
    expect(saved?.avatarUrl).toBe(url);

    const res = await fetch(url);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
  });

  it("replacing the avatar removes the previous file", async () => {
    const before = (await prisma.user.findUnique({ where: { id: user.id } }))!.avatarUrl!;
    await uploadService.upload(user, "avatar", undefined, PNG);
    const { data } = await supabaseAdmin!.storage.from("avatars").list(user.id);
    expect(data).toHaveLength(1);
    expect(before).not.toContain(data![0]!.name);
  });

  it("rejects non-images and foreign businesses", async () => {
    await expect(uploadService.upload(user, "avatar", undefined, Buffer.from("<svg/>"))).rejects.toMatchObject({ statusCode: 400 });
    await expect(uploadService.upload(user, "business-cover", randomUUID(), PNG)).rejects.toMatchObject({ statusCode: 404 });
  });
});
