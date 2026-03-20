import type {
  AnalyzeTopicHtmlRequest,
  AnalyzeTopicHtmlResponse,
  AssetRewrite,
  RenderTopicOutputsRequest,
  RenderTopicOutputsResponse
} from "./processor-types";

export const OFFSCREEN_DOCUMENT_PATH = "offscreen/index.html";

export function buildAnalyzeTopicHtmlRequest(cookedHtml: string): AnalyzeTopicHtmlRequest {
  return {
    type: "ANALYZE_TOPIC_HTML",
    cookedHtml
  };
}

export function buildRenderTopicOutputsRequest(input: {
  title: string;
  author: string;
  createdAt: string;
  topicUrl: string;
  cookedHtml: string;
  assetRewrites: AssetRewrite[];
  htmlSnapshotUrl?: string;
}): RenderTopicOutputsRequest {
  return {
    type: "RENDER_TOPIC_OUTPUTS",
    ...input
  };
}

export async function ensureOffscreenDocument(): Promise<void> {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [offscreenUrl]
  });

  if (contexts.length > 0) {
    return;
  }

  await chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: [chrome.offscreen.Reason.DOM_PARSER],
    justification: "Process linux.do cooked HTML into GitHub Markdown and HTML snapshots."
  });
}

export async function analyzeTopicHtml(cookedHtml: string): Promise<AnalyzeTopicHtmlResponse> {
  await ensureOffscreenDocument();
  return (await chrome.runtime.sendMessage(
    buildAnalyzeTopicHtmlRequest(cookedHtml)
  )) as AnalyzeTopicHtmlResponse;
}

export async function renderTopicOutputs(
  input: Parameters<typeof buildRenderTopicOutputsRequest>[0]
): Promise<RenderTopicOutputsResponse> {
  await ensureOffscreenDocument();
  return (await chrome.runtime.sendMessage(
    buildRenderTopicOutputsRequest(input)
  )) as RenderTopicOutputsResponse;
}
