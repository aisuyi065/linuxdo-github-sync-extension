import type { RuntimeMessage, RuntimeResponse } from "../lib/messages";
import { parseTopicUrl } from "../lib/linuxdo";
import { loadSettings } from "../lib/storage";
import { syncTopicFromUrl } from "../lib/sync";

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  void (async () => {
    switch (message.type) {
      case "SYNC_TOPIC": {
        const settings = await loadSettings();
        const result = await syncTopicFromUrl(message.url, settings);
        sendResponse(result satisfies RuntimeResponse);
        break;
      }
      case "GET_TOPIC_CONTEXT": {
        const parsedTopic = parseTopicUrl(message.url);
        sendResponse({
          canSync: Boolean(parsedTopic),
          topicId: parsedTopic?.topicId,
          slug: parsedTopic?.slug
        } satisfies RuntimeResponse);
        break;
      }
      case "OPEN_OPTIONS": {
        await chrome.runtime.openOptionsPage();
        sendResponse({
          status: "success",
          message: "已打开设置页"
        } satisfies RuntimeResponse);
        break;
      }
      default:
        sendResponse({
          status: "error",
          message: "不支持的消息类型"
        } satisfies RuntimeResponse);
    }
  })();

  return true;
});
