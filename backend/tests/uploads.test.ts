import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { detectImageType } from "../src/utils/image.js";

const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 ")]);

describe("image type detection (magic bytes)", () => {
  it("recognises JPEG, PNG and WebP", () => {
    expect(detectImageType(jpg)?.mime).toBe("image/jpeg");
    expect(detectImageType(png)?.mime).toBe("image/png");
    expect(detectImageType(webp)?.mime).toBe("image/webp");
  });

  it("rejects other content even if it claims to be an image", () => {
    expect(detectImageType(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(Buffer.from("GIF89a"))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe("POST /uploads", () => {
  const app = createApp();

  it("requires authentication", async () => {
    const res = await request(app).post("/api/v1/uploads?kind=avatar").set("Content-Type", "image/png").send(png);
    expect(res.status).toBe(401);
  });

  it("rejects bodies over the 5 MB limit with 413", async () => {
    const res = await request(app)
      .post("/api/v1/uploads?kind=avatar")
      .set("Content-Type", "image/png")
      .send(Buffer.alloc(5 * 1024 * 1024 + 10));
    expect(res.status).toBe(413);
  });
});
