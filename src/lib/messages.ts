import type { SyncResult } from "./types";

export type SyncMessageSource = "content" | "popup";

export interface SyncTopicMessage {
  type: "SYNC_TOPIC";
  source: SyncMessageSource;
  url: string;
  tabId?: number;
}

export interface OpenOptionsMessage {
  type: "OPEN_OPTIONS";
}

export interface GetTopicContextMessage {
  type: "GET_TOPIC_CONTEXT";
  url: string;
}

export type RuntimeMessage =
  | SyncTopicMessage
  | OpenOptionsMessage
  | GetTopicContextMessage;

export interface TopicContextResponse {
  canSync: boolean;
  topicId?: number;
  slug?: string;
}

export type RuntimeResponse = SyncResult | TopicContextResponse;
