import { describe, expect, it } from "vitest";

import {
  formatAssetFileName,
  getAssetPath,
  getHtmlPath,
  getMarkdownPath,
  getTopicDirectory,
  normalizeRootDirectory
} from "../../src/lib/paths";

describe("path helpers", () => {
  it("normalizes the root directory", () => {
    expect(normalizeRootDirectory("/posts/archive/")).toBe("posts/archive");
    expect(normalizeRootDirectory("")).toBe("posts");
  });

  it("creates deterministic topic output paths", () => {
    expect(getTopicDirectory("posts", 1783491)).toBe("posts/1783491");
    expect(getMarkdownPath("posts", 1783491)).toBe("posts/1783491/index.md");
    expect(getHtmlPath("posts", 1783491)).toBe("posts/1783491/index.html");
  });

  it("creates deterministic asset names and paths", () => {
    expect(formatAssetFileName(1, ".png")).toBe("001.png");
    expect(formatAssetFileName(12, "webp")).toBe("012.webp");
    expect(getAssetPath("posts", 1783491, 3, ".gif")).toBe(
      "posts/1783491/assets/003.gif"
    );
  });
});
