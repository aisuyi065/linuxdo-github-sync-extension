import { describe, expect, it, vi } from "vitest";

import {
  buildTopicJsonUrl,
  fetchFirstPostTopicData,
  parseTopicUrl
} from "../../src/lib/linuxdo";

describe("linuxdo topic helpers", () => {
  it("parses valid linux.do topic URLs", () => {
    expect(parseTopicUrl("https://linux.do/t/topic-name/1783491")).toEqual({
      origin: "https://linux.do",
      slug: "topic-name",
      topicId: 1783491,
      topicUrl: "https://linux.do/t/topic-name/1783491"
    });

    expect(parseTopicUrl("https://linux.do/t/topic-name/1783491/1?foo=bar")).toEqual({
      origin: "https://linux.do",
      slug: "topic-name",
      topicId: 1783491,
      topicUrl: "https://linux.do/t/topic-name/1783491"
    });
  });

  it("rejects unsupported URLs", () => {
    expect(parseTopicUrl("https://linux.do/latest")).toBeNull();
    expect(parseTopicUrl("https://example.com/t/topic-name/1783491")).toBeNull();
    expect(parseTopicUrl("not a url")).toBeNull();
  });

  it("builds the topic JSON URL", () => {
    const parsed = parseTopicUrl("https://linux.do/t/topic-name/1783491");
    expect(parsed).not.toBeNull();
    expect(buildTopicJsonUrl(parsed!)).toBe("https://linux.do/t/topic-name/1783491.json");
  });

  it("fetches first post data from topic JSON", async () => {
    const parsed = parseTopicUrl("https://linux.do/t/topic-name/1783491");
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

    await expect(fetchFirstPostTopicData(fetchImpl, parsed!)).resolves.toEqual({
      topicId: 1783491,
      slug: "topic-name",
      title: "Topic title",
      author: "hiddow",
      createdAt: "2026-03-20T00:00:00.000Z",
      topicUrl: "https://linux.do/t/topic-name/1783491",
      cookedHtml: "<p>Hello</p>"
    });
  });
});
