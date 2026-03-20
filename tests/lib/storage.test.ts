import { describe, expect, it } from "vitest";

import {
  getDefaultSettings,
  normalizePagesBaseUrl,
  normalizeRootDir,
  sanitizeSettings,
  validateGitHubSettings
} from "../../src/lib/storage";

describe("storage helpers", () => {
  it("returns stable defaults", () => {
    expect(getDefaultSettings()).toEqual({
      token: "",
      owner: "",
      repo: "",
      branch: "main",
      rootDir: "posts",
      pagesBaseUrl: "",
      enableHtmlSnapshot: true
    });
  });

  it("normalizes root directory and pages url", () => {
    expect(normalizeRootDir(" /custom/posts/ ")).toBe("custom/posts");
    expect(normalizeRootDir("")).toBe("posts");
    expect(normalizePagesBaseUrl("https://example.com/base///")).toBe(
      "https://example.com/base"
    );
  });

  it("sanitizes partial settings", () => {
    expect(
      sanitizeSettings({
        owner: "  aisuyi ",
        branch: "  ",
        rootDir: "/archive/posts/",
        pagesBaseUrl: "https://example.com/site/"
      })
    ).toMatchObject({
      owner: "aisuyi",
      branch: "main",
      rootDir: "archive/posts",
      pagesBaseUrl: "https://example.com/site"
    });
  });

  it("detects missing required GitHub settings", () => {
    expect(validateGitHubSettings({})).toEqual({
      isValid: false,
      missing: ["token", "owner", "repo"]
    });

    expect(
      validateGitHubSettings({
        token: "ghp_x",
        owner: "aisuyi",
        repo: "linuxdo-sync",
        branch: "main"
      })
    ).toEqual({
      isValid: true,
      missing: []
    });
  });
});
