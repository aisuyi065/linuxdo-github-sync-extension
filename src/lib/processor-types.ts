export interface AssetRewrite {
  originalUrl: string;
  relativePath: string;
}

export interface AnalyzeTopicHtmlRequest {
  type: "ANALYZE_TOPIC_HTML";
  cookedHtml: string;
}

export interface AnalyzeTopicHtmlResponse {
  imageUrls: string[];
}

export interface RenderTopicOutputsRequest {
  type: "RENDER_TOPIC_OUTPUTS";
  title: string;
  author: string;
  createdAt: string;
  topicUrl: string;
  cookedHtml: string;
  assetRewrites: AssetRewrite[];
  htmlSnapshotUrl?: string;
}

export interface RenderTopicOutputsResponse {
  markdown: string;
  html: string;
}

export type OffscreenRequest = AnalyzeTopicHtmlRequest | RenderTopicOutputsRequest;
export type OffscreenResponse = AnalyzeTopicHtmlResponse | RenderTopicOutputsResponse;
