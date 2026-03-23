import { mirrorAssets } from "./assets";
import {
  createAtomicTopicCommit,
  checkFileExists,
  toRepoConfig,
  type GitHubFileToCommit
} from "./github";
import { fetchFirstPostTopicData, parseTopicUrl } from "./linuxdo";
import { analyzeTopicHtml, renderTopicOutputs } from "./offscreen-client";
import {
  getAssetPath,
  getHtmlPath,
  getLegacyMarkdownPath,
  getMarkdownPath,
  getTopicDirectory,
  getTopicIndexPath,
  sanitizeTopicFolderName
} from "./paths";
import { sanitizeSettings, validateGitHubSettings, type SettingsValidationResult } from "./storage";
import type { SyncResult } from "./types";

export interface SyncDependencies {
  fetchImpl: typeof fetch;
  analyzeTopicHtml: typeof analyzeTopicHtml;
  renderTopicOutputs: typeof renderTopicOutputs;
  mirrorAssets: typeof mirrorAssets;
  checkFileExists: typeof checkFileExists;
  createAtomicTopicCommit: typeof createAtomicTopicCommit;
}

const DEFAULT_DEPENDENCIES: SyncDependencies = {
  fetchImpl: fetch,
  analyzeTopicHtml,
  renderTopicOutputs,
  mirrorAssets,
  checkFileExists,
  createAtomicTopicCommit
};

function buildSettingsError(result: SettingsValidationResult): SyncResult {
  return {
    status: "invalid",
    message: `请先完成 GitHub 配置：缺少 ${result.missing.join("、")}`
  };
}

function buildHtmlSnapshotUrl(pagesBaseUrl: string, htmlPath: string): string | undefined {
  const trimmed = pagesBaseUrl.trim().replace(/\/+$/g, "");
  if (!trimmed) {
    return undefined;
  }

  const encodedPath = htmlPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${trimmed}/${encodedPath}`;
}

function buildTopicFiles(input: {
  topicId: number;
  rootDir: string;
  folderName: string;
  title: string;
  topicUrl: string;
  markdown: string;
  html: string;
  mirroredAssets: Array<{ relativePath: string; bytes: Uint8Array }>;
  enableHtmlSnapshot: boolean;
}): GitHubFileToCommit[] {
  const files: GitHubFileToCommit[] = [
    {
      path: getMarkdownPath(input.rootDir, input.folderName),
      bytes: new TextEncoder().encode(input.markdown)
    },
    {
      path: getTopicIndexPath(input.rootDir, input.topicId),
      bytes: new TextEncoder().encode(
        JSON.stringify(
          {
            topicId: input.topicId,
            title: input.title,
            topicUrl: input.topicUrl,
            folderName: input.folderName
          },
          null,
          2
        )
      )
    }
  ];

  if (input.enableHtmlSnapshot) {
    files.push({
      path: getHtmlPath(input.rootDir, input.folderName),
      bytes: new TextEncoder().encode(input.html)
    });
  }

  for (const [index, asset] of input.mirroredAssets.entries()) {
    const extension = asset.relativePath.split(".").pop() ?? "bin";
    files.push({
      path: getAssetPath(input.rootDir, input.folderName, index + 1, extension),
      bytes: asset.bytes
    });
  }

  return files;
}

function mapSyncError(error: unknown): SyncResult {
  const message = error instanceof Error ? error.message : "未知错误";

  if (message.includes("Failed to download asset")) {
    return {
      status: "error",
      message: `图片下载失败：${message}`
    };
  }

  if (message.includes("Failed to fetch topic JSON")) {
    return {
      status: "error",
      message: `帖子数据获取失败：${message}`
    };
  }

  if (message.includes("branch ref")) {
    return {
      status: "error",
      message: `仓库分支读取失败：${message}`
    };
  }

  if (message.includes("404")) {
    return {
      status: "error",
      message: `仓库或分支不存在：${message}`
    };
  }

  if (message.includes("401") || message.includes("403")) {
    return {
      status: "error",
      message: `GitHub 鉴权失败或权限不足：${message}`
    };
  }

  return {
    status: "error",
    message
  };
}

export async function syncTopicFromUrl(
  url: string,
  rawSettings: Parameters<typeof sanitizeSettings>[0],
  dependencies: Partial<SyncDependencies> = {}
): Promise<SyncResult> {
  const deps = { ...DEFAULT_DEPENDENCIES, ...dependencies };
  const settings = sanitizeSettings(rawSettings);
  const settingsValidation = validateGitHubSettings(settings);

  if (!settingsValidation.isValid) {
    return buildSettingsError(settingsValidation);
  }

  const parsedTopic = parseTopicUrl(url);
  if (!parsedTopic) {
    return {
      status: "invalid",
      message: "当前页面不是 linux.do 帖子，无法同步"
    };
  }

  const repoConfig = toRepoConfig(settings);

  try {
    const indexPath = getTopicIndexPath(settings.rootDir, parsedTopic.topicId);
    const topicIndexExists = await deps.checkFileExists(deps.fetchImpl, repoConfig, indexPath);
    const legacyMarkdownExists = await deps.checkFileExists(
      deps.fetchImpl,
      repoConfig,
      getLegacyMarkdownPath(settings.rootDir, parsedTopic.topicId)
    );

    if (topicIndexExists || legacyMarkdownExists) {
      return {
        status: "duplicate",
        message: "该帖子已同步"
      };
    }

    const topicData = await fetchFirstPostTopicData(deps.fetchImpl, parsedTopic);
    const folderName = sanitizeTopicFolderName(topicData.title, topicData.topicId);
    const analyzed = await deps.analyzeTopicHtml(topicData.cookedHtml);
    const mirroredAssets = await deps.mirrorAssets(
      deps.fetchImpl,
      analyzed.imageUrls,
      settings.rootDir,
      folderName
    );

    const htmlPath = getHtmlPath(settings.rootDir, folderName);
    const rendered = await deps.renderTopicOutputs({
      title: topicData.title,
      author: topicData.author,
      createdAt: topicData.createdAt,
      topicUrl: topicData.topicUrl,
      cookedHtml: topicData.cookedHtml,
      assetRewrites: mirroredAssets.map((asset) => ({
        originalUrl: asset.originalUrl,
        relativePath: asset.relativePath
      })),
      htmlSnapshotUrl: settings.enableHtmlSnapshot
        ? buildHtmlSnapshotUrl(settings.pagesBaseUrl, htmlPath) ?? "./index.html"
        : undefined
    });

    const files = buildTopicFiles({
      topicId: topicData.topicId,
      rootDir: settings.rootDir,
      folderName,
      title: topicData.title,
      topicUrl: topicData.topicUrl,
      markdown: rendered.markdown,
      html: rendered.html,
      mirroredAssets,
      enableHtmlSnapshot: settings.enableHtmlSnapshot
    });

    await deps.createAtomicTopicCommit(
      deps.fetchImpl,
      repoConfig,
      `sync linux.do topic ${topicData.topicId}: ${topicData.title}`,
      files
    );

    return {
      status: "success",
      message: `同步成功：${getTopicDirectory(settings.rootDir, folderName)}`
    };
  } catch (error) {
    return mapSyncError(error);
  }
}
