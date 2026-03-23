import { describe, expect, it, vi } from "vitest";

import { syncTopicFromUrl } from "../../src/lib/sync";

const validSettings = {
  token: "ghp_x",
  owner: "aisuyi",
  repo: "linuxdo-sync",
  branch: "main",
  rootDir: "posts",
  pagesBaseUrl: "https://aisuyi.github.io/linuxdo-sync",
  enableHtmlSnapshot: true
};

describe("syncTopicFromUrl", () => {
  it("rejects missing settings", async () => {
    await expect(syncTopicFromUrl("https://linux.do/t/topic-name/1783491", {})).resolves.toEqual({
      status: "invalid",
      message: "请先完成 GitHub 配置：缺少 token、owner、repo"
    });
  });

  it("rejects unsupported URLs", async () => {
    await expect(syncTopicFromUrl("https://linux.do/latest", validSettings)).resolves.toEqual({
      status: "invalid",
      message: "当前页面不是 linux.do 帖子，无法同步"
    });
  });

  it("short-circuits duplicate topics", async () => {
    const checkFileExists = vi.fn().mockResolvedValue(true);

    await expect(
      syncTopicFromUrl("https://linux.do/t/topic-name/1783491", validSettings, {
        checkFileExists,
        analyzeTopicHtml: vi.fn(),
        renderTopicOutputs: vi.fn(),
        mirrorAssets: vi.fn(),
        createAtomicTopicCommit: vi.fn()
      })
    ).resolves.toEqual({
      status: "duplicate",
      message: "该帖子已同步"
    });
  });

  it("runs the sync pipeline in order", async () => {
    const sequence: string[] = [];
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: "Topic title",
          post_stream: {
            posts: [
              {
                username: "hiddow",
                created_at: "2026-03-20T00:00:00.000Z",
                cooked: "<p>Hello</p>"
              }
            ]
          }
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" }
        }
      )
    );

    const result = await syncTopicFromUrl("https://linux.do/t/topic-name/1783491", validSettings, {
      fetchImpl,
      checkFileExists: vi.fn(async () => {
        sequence.push("check");
        return false;
      }),
      analyzeTopicHtml: vi.fn(async () => {
        sequence.push("analyze");
        return { imageUrls: ["https://cdn.example.com/one.png"] };
      }),
      mirrorAssets: vi.fn(async () => {
        sequence.push("mirror");
        return [
          {
            originalUrl: "https://cdn.example.com/one.png",
            relativePath: "assets/001.png",
            bytes: new Uint8Array([1]),
            contentType: "image/png"
          }
        ];
      }),
      renderTopicOutputs: vi.fn(async (input) => {
        sequence.push("render");
        expect(input.htmlSnapshotUrl).toBe(
          "https://aisuyi.github.io/linuxdo-sync/posts/Topic%20title/index.html"
        );
        return {
          markdown: "# Topic title",
          html: "<h1>Topic title</h1>"
        };
      }),
      createAtomicTopicCommit: vi.fn(async (_fetchImpl, _repoConfig, message, files) => {
        sequence.push("commit");
        expect(message).toBe("sync linux.do topic 1783491: Topic title");
        expect(files.map((file: { path: string }) => file.path)).toEqual([
          "posts/Topic title/index.md",
          "posts/.topic-index/1783491.json",
          "posts/Topic title/index.html",
          "posts/Topic title/assets/001.png"
        ]);
        return "commit-sha";
      })
    });

    expect(result).toEqual({
      status: "success",
      message: "同步成功：posts/Topic title"
    });
    expect(sequence).toEqual(["check", "check", "analyze", "mirror", "render", "commit"]);
  });

  it("maps asset download failures to readable errors", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: "Topic title",
          post_stream: {
            posts: [
              {
                username: "hiddow",
                created_at: "2026-03-20T00:00:00.000Z",
                cooked: "<p>Hello</p>"
              }
            ]
          }
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" }
        }
      )
    );

    await expect(
      syncTopicFromUrl("https://linux.do/t/topic-name/1783491", validSettings, {
        fetchImpl,
        checkFileExists: vi.fn().mockResolvedValue(false),
        analyzeTopicHtml: vi.fn().mockResolvedValue({
          imageUrls: ["https://cdn.example.com/one.png"]
        }),
        mirrorAssets: vi.fn().mockRejectedValue(new Error("Failed to download asset: 403 https://cdn.example.com/one.png")),
        renderTopicOutputs: vi.fn(),
        createAtomicTopicCommit: vi.fn()
      })
    ).resolves.toEqual({
      status: "error",
      message: "图片下载失败：Failed to download asset: 403 https://cdn.example.com/one.png"
    });
  });
});
