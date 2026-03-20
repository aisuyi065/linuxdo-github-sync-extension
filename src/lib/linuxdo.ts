import type { ParsedTopicUrl, TopicFirstPostData } from "./types";

interface TopicApiPost {
  username?: string;
  created_at?: string;
  cooked?: string;
}

interface TopicApiResponse {
  title?: string;
  post_stream?: {
    posts?: TopicApiPost[];
  };
}

const TOPIC_PATH_RE = /^\/t\/([^/]+)\/(\d+)(?:\/\d+)?\/?$/;

export function parseTopicUrl(url: string): ParsedTopicUrl | null {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }

  if (!/linux\.do$/i.test(parsedUrl.hostname)) {
    return null;
  }

  const pathname = parsedUrl.pathname.replace(/\/+$/, "");
  const match = pathname.match(TOPIC_PATH_RE);

  if (!match) {
    return null;
  }

  const [, slug, topicIdRaw] = match;
  const topicId = Number(topicIdRaw);

  if (!Number.isInteger(topicId) || topicId <= 0) {
    return null;
  }

  return {
    origin: parsedUrl.origin,
    slug,
    topicId,
    topicUrl: `${parsedUrl.origin}/t/${slug}/${topicId}`
  };
}

export function buildTopicJsonUrl(parsedTopic: ParsedTopicUrl): string {
  return `${parsedTopic.origin}/t/${parsedTopic.slug}/${parsedTopic.topicId}.json`;
}

export async function fetchFirstPostTopicData(
  fetchImpl: typeof fetch,
  parsedTopic: ParsedTopicUrl
): Promise<TopicFirstPostData> {
  const response = await fetchImpl(buildTopicJsonUrl(parsedTopic), {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch topic JSON: ${response.status}`);
  }

  const payload = (await response.json()) as TopicApiResponse;
  const firstPost = payload.post_stream?.posts?.[0];

  if (!payload.title || !firstPost?.cooked || !firstPost.created_at) {
    throw new Error("Topic JSON is missing required first post fields");
  }

  return {
    topicId: parsedTopic.topicId,
    slug: parsedTopic.slug,
    title: payload.title,
    author: firstPost.username || "unknown",
    createdAt: firstPost.created_at,
    topicUrl: parsedTopic.topicUrl,
    cookedHtml: firstPost.cooked
  };
}
