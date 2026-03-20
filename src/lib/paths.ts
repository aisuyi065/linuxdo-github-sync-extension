export function normalizeRootDirectory(rootDir: string): string {
  const trimmed = rootDir.trim().replace(/^\/+|\/+$/g, "");
  return trimmed || "posts";
}

export function getTopicDirectory(rootDir: string, topicId: number): string {
  return `${normalizeRootDirectory(rootDir)}/${topicId}`;
}

export function getMarkdownPath(rootDir: string, topicId: number): string {
  return `${getTopicDirectory(rootDir, topicId)}/index.md`;
}

export function getHtmlPath(rootDir: string, topicId: number): string {
  return `${getTopicDirectory(rootDir, topicId)}/index.html`;
}

export function formatAssetFileName(index: number, extension: string): string {
  const normalizedExt = extension.replace(/^\./, "");
  return `${String(index).padStart(3, "0")}.${normalizedExt}`;
}

export function getAssetPath(
  rootDir: string,
  topicId: number,
  index: number,
  extension: string
): string {
  return `${getTopicDirectory(rootDir, topicId)}/assets/${formatAssetFileName(index, extension)}`;
}
