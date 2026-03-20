import type { GitHubSettings } from "./types";

export interface GitHubRepoConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

export interface GitHubTreeEntry {
  path: string;
  mode: "100644";
  type: "blob";
  sha: string;
}

export interface GitHubFileToCommit {
  path: string;
  bytes: Uint8Array;
}

interface GitHubRefResponse {
  object?: {
    sha?: string;
  };
}

interface GitHubCommitResponse {
  tree?: {
    sha?: string;
  };
}

interface GitHubShaResponse {
  sha?: string;
}

const GITHUB_API_ROOT = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";

function encodePath(path: string): string {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export function createGitHubHeaders(token: string): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": GITHUB_API_VERSION
  };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

async function githubRequest(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  return fetchImpl(`${GITHUB_API_ROOT}/repos/${config.owner}/${config.repo}${path}`, {
    ...init,
    headers: {
      ...createGitHubHeaders(config.token),
      ...(init.headers ?? {})
    }
  });
}

export async function checkFileExists(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  filePath: string
): Promise<boolean> {
  const response = await githubRequest(
    fetchImpl,
    config,
    `/contents/${encodePath(filePath)}?ref=${encodeURIComponent(config.branch)}`
  );

  if (response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error(`Failed to check repository path: ${response.status}`);
  }

  return true;
}

export async function getBranchHeadCommitSha(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig
): Promise<string> {
  const response = await githubRequest(fetchImpl, config, `/git/ref/heads/${config.branch}`);

  if (!response.ok) {
    throw new Error(`Failed to read branch ref: ${response.status}`);
  }

  const payload = (await response.json()) as GitHubRefResponse;
  const sha = payload.object?.sha;

  if (!sha) {
    throw new Error("GitHub branch ref response is missing commit sha");
  }

  return sha;
}

export async function getCommitTreeSha(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  commitSha: string
): Promise<string> {
  const response = await githubRequest(fetchImpl, config, `/git/commits/${commitSha}`);

  if (!response.ok) {
    throw new Error(`Failed to read commit: ${response.status}`);
  }

  const payload = (await response.json()) as GitHubCommitResponse;
  const treeSha = payload.tree?.sha;

  if (!treeSha) {
    throw new Error("GitHub commit response is missing tree sha");
  }

  return treeSha;
}

export async function createBlob(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  bytes: Uint8Array
): Promise<string> {
  const response = await githubRequest(fetchImpl, config, "/git/blobs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      content: bytesToBase64(bytes),
      encoding: "base64"
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to create blob: ${response.status}`);
  }

  const payload = (await response.json()) as GitHubShaResponse;

  if (!payload.sha) {
    throw new Error("GitHub blob response is missing sha");
  }

  return payload.sha;
}

export async function createTree(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  baseTreeSha: string,
  entries: GitHubTreeEntry[]
): Promise<string> {
  const response = await githubRequest(fetchImpl, config, "/git/trees", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: entries
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to create tree: ${response.status}`);
  }

  const payload = (await response.json()) as GitHubShaResponse;

  if (!payload.sha) {
    throw new Error("GitHub tree response is missing sha");
  }

  return payload.sha;
}

export async function createCommit(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  message: string,
  treeSha: string,
  parentCommitSha: string
): Promise<string> {
  const response = await githubRequest(fetchImpl, config, "/git/commits", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message,
      tree: treeSha,
      parents: [parentCommitSha]
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to create commit: ${response.status}`);
  }

  const payload = (await response.json()) as GitHubShaResponse;

  if (!payload.sha) {
    throw new Error("GitHub commit creation response is missing sha");
  }

  return payload.sha;
}

export async function updateBranchReference(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  commitSha: string
): Promise<void> {
  const response = await githubRequest(fetchImpl, config, `/git/refs/heads/${config.branch}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      sha: commitSha,
      force: false
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to update branch ref: ${response.status}`);
  }
}

export async function createAtomicTopicCommit(
  fetchImpl: typeof fetch,
  config: GitHubRepoConfig,
  message: string,
  files: GitHubFileToCommit[]
): Promise<string> {
  const parentCommitSha = await getBranchHeadCommitSha(fetchImpl, config);
  const baseTreeSha = await getCommitTreeSha(fetchImpl, config, parentCommitSha);

  const entries: GitHubTreeEntry[] = [];
  for (const file of files) {
    const blobSha = await createBlob(fetchImpl, config, file.bytes);
    entries.push({
      path: file.path,
      mode: "100644",
      type: "blob",
      sha: blobSha
    });
  }

  const treeSha = await createTree(fetchImpl, config, baseTreeSha, entries);
  const commitSha = await createCommit(fetchImpl, config, message, treeSha, parentCommitSha);
  await updateBranchReference(fetchImpl, config, commitSha);

  return commitSha;
}

export function toRepoConfig(settings: Pick<GitHubSettings, "token" | "owner" | "repo" | "branch">): GitHubRepoConfig {
  return {
    token: settings.token,
    owner: settings.owner,
    repo: settings.repo,
    branch: settings.branch
  };
}
