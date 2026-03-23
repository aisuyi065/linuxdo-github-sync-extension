import { describe, expect, it } from "vitest";

import {
  formatAssetFileName,
  getAssetPath,
  getHtmlPath,
  getLegacyMarkdownPath,
  getMarkdownPath,
  getTopicIndexPath,
  getTopicDirectory,
  normalizeRootDirectory,
  sanitizeTopicFolderName
} from "../../src/lib/paths";

describe("path helpers", () => {
  it("normalizes the root directory", () => {
    expect(normalizeRootDirectory("/posts/archive/")).toBe("posts/archive");
    expect(normalizeRootDirectory("")).toBe("posts");
  });

  it("creates deterministic topic output paths", () => {
    const folderName = sanitizeTopicFolderName("终于，这个提示词让 gpt 说话正常点了", 1783491);
    expect(folderName).toBe("终于，这个提示词让 gpt 说话正常点了");
    expect(getTopicDirectory("posts", folderName)).toBe("posts/终于，这个提示词让 gpt 说话正常点了");
    expect(getMarkdownPath("posts", folderName)).toBe(
      "posts/终于，这个提示词让 gpt 说话正常点了/index.md"
    );
    expect(getHtmlPath("posts", folderName)).toBe(
      "posts/终于，这个提示词让 gpt 说话正常点了/index.html"
    );
    expect(getTopicIndexPath("posts", 1783491)).toBe("posts/.topic-index/1783491.json");
    expect(getLegacyMarkdownPath("posts", 1783491)).toBe("posts/1783491/index.md");
  });

  it("creates deterministic asset names and paths", () => {
    expect(formatAssetFileName(1, ".png")).toBe("001.png");
    expect(formatAssetFileName(12, "webp")).toBe("012.webp");
    expect(getAssetPath("posts", "帖子标题", 3, ".gif")).toBe(
      "posts/帖子标题/assets/003.gif"
    );
  });
});
