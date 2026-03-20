import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

import type {
  AnalyzeTopicHtmlRequest,
  AnalyzeTopicHtmlResponse,
  OffscreenRequest,
  RenderTopicOutputsRequest,
  RenderTopicOutputsResponse
} from "../lib/processor-types";

const SNAPSHOT_CSS = `
:root {
  color-scheme: light dark;
}
body {
  background: #f6f8fa;
  color: #24292f;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.65;
  margin: 0;
}
.page {
  margin: 0 auto;
  max-width: 860px;
  padding: 32px 20px 64px;
}
.meta {
  background: #ffffff;
  border: 1px solid #d0d7de;
  border-radius: 12px;
  margin-bottom: 24px;
  padding: 20px 24px;
}
.meta h1 {
  font-size: 32px;
  line-height: 1.25;
  margin: 0 0 16px;
}
.meta-list {
  color: #57606a;
  display: grid;
  gap: 8px;
}
.topic-body {
  background: #ffffff;
  border: 1px solid #d0d7de;
  border-radius: 12px;
  overflow: hidden;
  padding: 28px 32px;
}
.topic-body img {
  border-radius: 10px;
  display: block;
  height: auto;
  margin: 16px auto;
  max-width: 100%;
}
.topic-body pre {
  background: #0d1117;
  border-radius: 10px;
  color: #e6edf3;
  overflow-x: auto;
  padding: 16px;
}
.topic-body code {
  background: rgba(175, 184, 193, 0.2);
  border-radius: 6px;
  padding: 0.15em 0.35em;
}
.topic-body pre code {
  background: transparent;
  padding: 0;
}
.topic-body blockquote {
  border-left: 4px solid #0969da;
  color: #57606a;
  margin: 16px 0;
  padding: 8px 0 8px 16px;
}
.topic-body table {
  border-collapse: collapse;
  display: block;
  margin: 16px 0;
  overflow-x: auto;
  width: 100%;
}
.topic-body th,
.topic-body td {
  border: 1px solid #d0d7de;
  padding: 8px 12px;
}
.topic-body a {
  color: #0969da;
  text-decoration: none;
}
.topic-body a:hover {
  text-decoration: underline;
}
.topic-body aside.onebox {
  border: 1px solid #d0d7de;
  border-radius: 10px;
  margin: 16px 0;
  padding: 16px;
}
`;

function createBodyDocument(cookedHtml: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(`<body>${cookedHtml}</body>`, "text/html");
}

function collectUniqueImageUrls(request: AnalyzeTopicHtmlRequest): AnalyzeTopicHtmlResponse {
  const document = createBodyDocument(request.cookedHtml);
  const imageUrls: string[] = [];
  const seen = new Set<string>();

  for (const image of document.body.querySelectorAll<HTMLImageElement>("img[src]")) {
    const imageUrl = image.getAttribute("src");
    if (!imageUrl || seen.has(imageUrl)) {
      continue;
    }

    seen.add(imageUrl);
    imageUrls.push(imageUrl);
  }

  return { imageUrls };
}

function rewriteAssetUrls(document: Document, assetRewrites: RenderTopicOutputsRequest["assetRewrites"]): void {
  const rewriteMap = new Map(assetRewrites.map((asset) => [asset.originalUrl, asset.relativePath]));

  for (const image of document.body.querySelectorAll<HTMLImageElement>("img[src]")) {
    const originalSrc = image.getAttribute("src");
    if (!originalSrc) {
      continue;
    }

    const relativePath = rewriteMap.get(originalSrc);
    if (!relativePath) {
      continue;
    }

    image.setAttribute("src", relativePath);

    const parentLink = image.closest("a[href]") as HTMLAnchorElement | null;
    if (parentLink?.getAttribute("href") === originalSrc) {
      parentLink.setAttribute("href", relativePath);
    }
  }
}

function buildMarkdown(request: RenderTopicOutputsRequest, contentHtml: string): string {
  const turndownService = new TurndownService({
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    headingStyle: "atx"
  });
  turndownService.use(gfm);

  const lines = [
    `# ${request.title}`,
    "",
    `- 作者：${request.author}`,
    `- 发布时间：${request.createdAt}`,
    `- 原帖链接：[${request.topicUrl}](${request.topicUrl})`
  ];

  if (request.htmlSnapshotUrl) {
    lines.push(`- 高保真页面：[查看 HTML 快照](${request.htmlSnapshotUrl})`);
  }

  lines.push("", "---", "");
  lines.push(turndownService.turndown(contentHtml).trim());

  return `${lines.join("\n")}\n`;
}

function buildHtml(request: RenderTopicOutputsRequest, contentHtml: string): string {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${request.title}</title>
    <style>${SNAPSHOT_CSS}</style>
  </head>
  <body>
    <main class="page">
      <section class="meta">
        <h1>${request.title}</h1>
        <div class="meta-list">
          <div>作者：${request.author}</div>
          <div>发布时间：${request.createdAt}</div>
          <div>原帖链接：<a href="${request.topicUrl}">${request.topicUrl}</a></div>
        </div>
      </section>
      <article class="topic-body">
        ${contentHtml}
      </article>
    </main>
  </body>
</html>
`;
}

function renderTopicOutputs(request: RenderTopicOutputsRequest): RenderTopicOutputsResponse {
  const document = createBodyDocument(request.cookedHtml);
  rewriteAssetUrls(document, request.assetRewrites);
  const contentHtml = document.body.innerHTML.trim();

  return {
    markdown: buildMarkdown(request, contentHtml),
    html: buildHtml(request, contentHtml)
  };
}

chrome.runtime.onMessage.addListener((message: OffscreenRequest, _sender, sendResponse) => {
  if (!message || typeof message !== "object" || !("type" in message)) {
    return undefined;
  }

  try {
    switch (message.type) {
      case "ANALYZE_TOPIC_HTML":
        sendResponse(collectUniqueImageUrls(message));
        return false;
      case "RENDER_TOPIC_OUTPUTS":
        sendResponse(renderTopicOutputs(message));
        return false;
      default:
        return undefined;
    }
  } catch (error) {
    sendResponse({
      error: error instanceof Error ? error.message : "Unknown offscreen error"
    });
    return false;
  }
});
