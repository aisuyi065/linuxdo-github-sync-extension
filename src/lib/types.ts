export interface GitHubSettings {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  rootDir: string;
  pagesBaseUrl: string;
  enableHtmlSnapshot: boolean;
}

export interface ParsedTopicUrl {
  origin: string;
  slug: string;
  topicId: number;
  topicUrl: string;
}

export interface TopicFirstPostData {
  topicId: number;
  slug: string;
  title: string;
  author: string;
  createdAt: string;
  topicUrl: string;
  cookedHtml: string;
}

export type SyncStatus = "success" | "duplicate" | "error" | "invalid";

export interface SyncResult {
  status: SyncStatus;
  message: string;
}

export interface ProcessedAsset {
  originalUrl: string;
  relativePath: string;
  fileName: string;
  contentType: string;
}
