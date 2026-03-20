import type { SyncResult } from "../lib/types";

function isTopicPage(url: string): boolean {
  try {
    return /^https:\/\/(?:[^/]+\.)?linux\.do\/t\/[^/]+\/\d+/.test(url);
  } catch {
    return false;
  }
}

function createStatusElement(): HTMLParagraphElement {
  const status = document.createElement("p");
  status.className = "linuxdo-sync-status";
  status.textContent = "准备就绪";
  return status;
}

function mountSyncButton(): void {
  if (!isTopicPage(window.location.href) || document.querySelector(".linuxdo-sync-wrap")) {
    return;
  }

  const anchor =
    document.querySelector(".topic-body") ??
    document.querySelector("#topic-title") ??
    document.querySelector("main");

  if (!anchor || !(anchor instanceof HTMLElement)) {
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "linuxdo-sync-wrap";

  const button = document.createElement("button");
  button.className = "linuxdo-sync-fab";
  button.type = "button";
  button.textContent = "同步到 GitHub";

  const status = createStatusElement();

  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "正在同步...";
    status.className = "linuxdo-sync-status";

    const result = (await chrome.runtime.sendMessage({
      type: "SYNC_TOPIC",
      source: "content",
      url: window.location.href
    })) as SyncResult;

    status.textContent = result.message;
    status.className = `linuxdo-sync-status ${
      result.status === "success" || result.status === "duplicate" ? "success" : "error"
    }`;
    button.disabled = false;
  });

  wrapper.append(button, status);
  anchor.prepend(wrapper);
}

function reconcileButton(): void {
  const existing = document.querySelector(".linuxdo-sync-wrap");
  if (!isTopicPage(window.location.href)) {
    existing?.remove();
    return;
  }

  if (!existing) {
    mountSyncButton();
  }
}

let lastUrl = window.location.href;
reconcileButton();
window.setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    document.querySelector(".linuxdo-sync-wrap")?.remove();
    reconcileButton();
    return;
  }

  reconcileButton();
}, 800);
