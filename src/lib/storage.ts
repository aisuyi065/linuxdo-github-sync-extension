import type { GitHubSettings } from "./types";

const STORAGE_KEY = "settings";

export interface SettingsValidationResult {
  isValid: boolean;
  missing: Array<keyof Pick<GitHubSettings, "token" | "owner" | "repo" | "branch">>;
}

export function getDefaultSettings(): GitHubSettings {
  return {
    token: "",
    owner: "",
    repo: "",
    branch: "main",
    rootDir: "posts",
    pagesBaseUrl: "",
    enableHtmlSnapshot: true
  };
}

export function normalizeRootDir(rootDir: string): string {
  const trimmed = rootDir.trim().replace(/^\/+|\/+$/g, "");
  return trimmed || "posts";
}

export function normalizePagesBaseUrl(pagesBaseUrl: string): string {
  return pagesBaseUrl.trim().replace(/\/+$/g, "");
}

export function sanitizeSettings(
  settings: Partial<GitHubSettings> | undefined
): GitHubSettings {
  const defaults = getDefaultSettings();
  return {
    ...defaults,
    ...settings,
    token: settings?.token?.trim() ?? defaults.token,
    owner: settings?.owner?.trim() ?? defaults.owner,
    repo: settings?.repo?.trim() ?? defaults.repo,
    branch: settings?.branch?.trim() || defaults.branch,
    rootDir: normalizeRootDir(settings?.rootDir ?? defaults.rootDir),
    pagesBaseUrl: normalizePagesBaseUrl(settings?.pagesBaseUrl ?? defaults.pagesBaseUrl),
    enableHtmlSnapshot: settings?.enableHtmlSnapshot ?? defaults.enableHtmlSnapshot
  };
}

export function validateGitHubSettings(
  settings: Partial<GitHubSettings> | undefined
): SettingsValidationResult {
  const sanitized = sanitizeSettings(settings);
  const missing: SettingsValidationResult["missing"] = [];

  for (const key of ["token", "owner", "repo", "branch"] as const) {
    if (!sanitized[key]) {
      missing.push(key);
    }
  }

  return {
    isValid: missing.length === 0,
    missing
  };
}

export async function loadSettings(): Promise<GitHubSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return sanitizeSettings(result[STORAGE_KEY] as Partial<GitHubSettings> | undefined);
}

export async function saveSettings(settings: Partial<GitHubSettings>): Promise<GitHubSettings> {
  const sanitized = sanitizeSettings(settings);
  await chrome.storage.local.set({ [STORAGE_KEY]: sanitized });
  return sanitized;
}
