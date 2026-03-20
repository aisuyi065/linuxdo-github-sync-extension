import type { SyncResult } from "../lib/types";

const titleElement = document.querySelector<HTMLHeadingElement>("#title");
const summaryElement = document.querySelector<HTMLParagraphElement>("#summary");
const statusElement = document.querySelector<HTMLParagraphElement>("#status");
const syncButton = document.querySelector<HTMLButtonElement>("#sync-button");
const settingsButton = document.querySelector<HTMLButtonElement>("#settings-button");

let activeTopicUrl = "";

function setStatus(message: string, variant: "success" | "error" | "neutral" = "neutral"): void {
  if (!statusElement) {
    return;
  }

  statusElement.textContent = message;
  statusElement.className = `status${variant === "neutral" ? "" : ` ${variant}`}`;
}

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function initPopup(): Promise<void> {
  const activeTab = await getActiveTab();
  const url = activeTab?.url ?? "";
  const pageTitle = activeTab?.title ?? "当前页面";

  if (!url) {
    titleElement!.textContent = "没拿到当前标签页";
    summaryElement!.textContent = "当前标签页 URL 不可用。";
    return;
  }

  const context = (await chrome.runtime.sendMessage({
    type: "GET_TOPIC_CONTEXT",
    url
  })) as { canSync: boolean };

  if (!context.canSync) {
    titleElement!.textContent = "当前页面不可同步";
    summaryElement!.textContent = "请打开 linux.do 的帖子页再点我。";
    syncButton!.disabled = true;
    return;
  }

  activeTopicUrl = url;
  titleElement!.textContent = pageTitle;
  summaryElement!.textContent = "这页是支持同步的帖子页，点一下就能发到 GitHub。";
  syncButton!.disabled = false;
}

async function handleSync(): Promise<void> {
  if (!activeTopicUrl) {
    return;
  }

  syncButton!.disabled = true;
  setStatus("正在同步...");

  const result = (await chrome.runtime.sendMessage({
    type: "SYNC_TOPIC",
    source: "popup",
    url: activeTopicUrl
  })) as SyncResult;

  setStatus(result.message, result.status === "success" || result.status === "duplicate" ? "success" : "error");
  syncButton!.disabled = false;
}

void initPopup();
syncButton?.addEventListener("click", () => void handleSync());
settingsButton?.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "OPEN_OPTIONS" });
});
