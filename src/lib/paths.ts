export function normalizeRootDirectory(rootDir: string): string {
  const trimmed = rootDir.trim().replace(/^\/+|\/+$/g, "");
  return trimmed || "posts";
}

export function sanitizeTopicFolderName(title: string, topicId?: number): string {
  const sanitized = title
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\.+$/g, "")
    .slice(0, 80)
    .trim();

  if (sanitized) {
    return sanitized;
  }

  return topicId ? `topic-${topicId}` : "topic";
}

export function getTopicDirectory(rootDir: string, folderName: string): string {
  return `${normalizeRootDirectory(rootDir)}/${folderName}`;
}

export function getMarkdownPath(rootDir: string, folderName: string): string {
  return `${getTopicDirectory(rootDir, folderName)}/index.md`;
}

export function getHtmlPath(rootDir: string, folderName: string): string {
  return `${getTopicDirectory(rootDir, folderName)}/index.html`;
}

export function formatAssetFileName(index: number, extension: string): string {
  const normalizedExt = extension.replace(/^\./, "");
  return `${String(index).padStart(3, "0")}.${normalizedExt}`;
}

export function getAssetPath(
  rootDir: string,
  folderName: string,
  index: number,
  extension: string
): string {
  return `${getTopicDirectory(rootDir, folderName)}/assets/${formatAssetFileName(index, extension)}`;
}

export function getTopicIndexPath(rootDir: string, topicId: number): string {
  return `${normalizeRootDirectory(rootDir)}/.topic-index/${topicId}.json`;
}

export function getLegacyTopicDirectory(rootDir: string, topicId: number): string {
  return `${normalizeRootDirectory(rootDir)}/${topicId}`;
}

export function getLegacyMarkdownPath(rootDir: string, topicId: number): string {
  return `${getLegacyTopicDirectory(rootDir, topicId)}/index.md`;
}
