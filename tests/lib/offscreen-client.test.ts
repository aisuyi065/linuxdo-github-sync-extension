import { describe, expect, it } from "vitest";

import {
  OFFSCREEN_DOCUMENT_PATH,
  buildAnalyzeTopicHtmlRequest,
  buildRenderTopicOutputsRequest
} from "../../src/lib/offscreen-client";

describe("offscreen client helpers", () => {
  it("exposes the offscreen document path", () => {
    expect(OFFSCREEN_DOCUMENT_PATH).toBe("offscreen/index.html");
  });

  it("builds offscreen request payloads", () => {
    expect(buildAnalyzeTopicHtmlRequest("<p>Hello</p>")).toEqual({
      type: "ANALYZE_TOPIC_HTML",
      cookedHtml: "<p>Hello</p>"
    });

    expect(
      buildRenderTopicOutputsRequest({
      title: "Title",
      author: "aisuyi",
      createdAt: "2026-03-20T00:00:00.000Z",
      topicUrl: "https://linux.do/t/topic-name/1783491",
      cookedHtml: "<p>Hello</p>",
      assetRewrites: [{ originalUrl: "https://a", relativePath: "assets/001.png" }],
      htmlSnapshotUrl: "https://example.com/posts/1783491/index.html"
    })
    ).toEqual({
      type: "RENDER_TOPIC_OUTPUTS",
      title: "Title",
      author: "aisuyi",
      createdAt: "2026-03-20T00:00:00.000Z",
      topicUrl: "https://linux.do/t/topic-name/1783491",
      cookedHtml: "<p>Hello</p>",
      assetRewrites: [{ originalUrl: "https://a", relativePath: "assets/001.png" }],
      htmlSnapshotUrl: "https://example.com/posts/1783491/index.html"
    });
  });
});
