import { getAssetPath } from "./paths";

export interface DownloadedAsset {
  originalUrl: string;
  bytes: Uint8Array;
  contentType: string;
}

export interface MirroredAsset {
  originalUrl: string;
  relativePath: string;
  bytes: Uint8Array;
  contentType: string;
}

const CONTENT_TYPE_TO_EXTENSION: Record<string, string> = {
  "image/apng": "apng",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp"
};

export function getFileExtensionFromContentType(contentType: string): string {
  const normalized = contentType.split(";")[0].trim().toLowerCase();
  const extension = CONTENT_TYPE_TO_EXTENSION[normalized];

  if (!extension) {
    throw new Error(`Unsupported asset content type: ${contentType}`);
  }

  return extension;
}

export async function downloadAsset(
  fetchImpl: typeof fetch,
  url: string
): Promise<DownloadedAsset> {
  const response = await fetchImpl(url);

  if (!response.ok) {
    throw new Error(`Failed to download asset: ${response.status} ${url}`);
  }

  const contentType = response.headers.get("Content-Type");

  if (!contentType) {
    throw new Error(`Asset response missing content type: ${url}`);
  }

  return {
    originalUrl: url,
    bytes: new Uint8Array(await response.arrayBuffer()),
    contentType
  };
}

export async function mirrorAssets(
  fetchImpl: typeof fetch,
  imageUrls: string[],
  rootDir: string,
  folderName: string
): Promise<MirroredAsset[]> {
  const mirroredAssets: MirroredAsset[] = [];

  for (const [index, imageUrl] of imageUrls.entries()) {
    const downloaded = await downloadAsset(fetchImpl, imageUrl);
    const extension = getFileExtensionFromContentType(downloaded.contentType);

    mirroredAssets.push({
      originalUrl: imageUrl,
      relativePath: getAssetPath(rootDir, folderName, index + 1, extension).replace(
        `${rootDir}/${folderName}/`,
        ""
      ),
      bytes: downloaded.bytes,
      contentType: downloaded.contentType
    });
  }

  return mirroredAssets;
}
