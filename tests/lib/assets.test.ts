import { describe, expect, it, vi } from "vitest";

import {
  downloadAsset,
  getFileExtensionFromContentType,
  mirrorAssets
} from "../../src/lib/assets";

describe("asset helpers", () => {
  it("maps content types to extensions", () => {
    expect(getFileExtensionFromContentType("image/png")).toBe("png");
    expect(getFileExtensionFromContentType("image/webp; charset=binary")).toBe("webp");
    expect(() => getFileExtensionFromContentType("application/json")).toThrow(
      "Unsupported asset content type"
    );
  });

  it("downloads binary asset payloads", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: {
          "Content-Type": "image/png"
        }
      })
    );

    await expect(downloadAsset(fetchImpl, "https://cdn.example.com/image.png")).resolves.toEqual({
      originalUrl: "https://cdn.example.com/image.png",
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "image/png"
    });
  });

  it("mirrors assets into topic-relative paths", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(new Uint8Array([1]), {
          status: 200,
          headers: { "Content-Type": "image/png" }
        })
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([2]), {
          status: 200,
          headers: { "Content-Type": "image/webp" }
        })
      );

    await expect(
      mirrorAssets(
        fetchImpl,
        ["https://cdn.example.com/one.png", "https://cdn.example.com/two.webp"],
        "posts",
        1783491
      )
    ).resolves.toEqual([
      {
        originalUrl: "https://cdn.example.com/one.png",
        relativePath: "assets/001.png",
        bytes: new Uint8Array([1]),
        contentType: "image/png"
      },
      {
        originalUrl: "https://cdn.example.com/two.webp",
        relativePath: "assets/002.webp",
        bytes: new Uint8Array([2]),
        contentType: "image/webp"
      }
    ]);
  });
});
