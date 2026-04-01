import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { env } from "@cashflow/core/config/server.env";
import type { AppVersion, Metadata, UpdateType } from "./updater.schema";
import { logger } from "../../utils/logger";

const isProduction = env.NODE_ENV === "production";
const UPDATES_DIR = join(process.cwd(), "updates");
const METADATA_FILE = join(UPDATES_DIR, "metadata.json");
const R2_BUCKET_NAME = env.R2_BUCKET_NAME || "apkfiles";
const R2_BUILDS_PREFIX = "builds/";

const s3Client = new S3Client({
  region: "auto",
  endpoint: env.R2_ENDPOINT,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID || "",
    secretAccessKey: env.R2_SECRET_ACCESS_KEY || "",
  },
});

(async () => {
  if (!existsSync(UPDATES_DIR)) {
    await mkdir(UPDATES_DIR, { recursive: true });
  }
})();

export async function loadMetadata(): Promise<Metadata> {
  try {
    if (existsSync(METADATA_FILE)) {
      const content = await readFile(METADATA_FILE, "utf-8");
      return JSON.parse(content) as Metadata;
    }
  } catch (error) {
    logger.error("Failed to load metadata: " + (error instanceof Error ? error.message : error));
  }
  return {};
}

export async function saveMetadata(metadata: Metadata): Promise<void> {
  try {
    await writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));
  } catch (error) {
    logger.error("Failed to save metadata: " + (error instanceof Error ? error.message : error));
  }
}

function compareVersions(v1: string, v2: string): number {
  const parts1 = v1.split(".").map(Number);
  const parts2 = v2.split(".").map(Number);
  const len = Math.max(parts1.length, parts2.length);
  for (let i = 0; i < len; i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

export function getLatestVersion(versions: AppVersion[], type: UpdateType): AppVersion | null {
  const filteredVersions = versions.filter((v) => v.updateType === type);
  if (filteredVersions.length === 0) return null;

  return filteredVersions.reduce((latest, current) =>
    compareVersions(current.version, latest.version) > 0 ? current : latest,
  );
}

function getFileExtension(type: UpdateType): string {
  return type === "BINARY" ? "apk" : "zip";
}

function generateR2Key(appId: string, platform: string, type: UpdateType, version: string): string {
  const extension = getFileExtension(type);
  return `${appId}/${platform}/${type}/${version}/bundle.${extension}`;
}

export function generateDownloadUrl(
  appId: string,
  platform: string,
  type: UpdateType,
  version: string,
): string {
  if (isProduction) {
    if (!env.R2_PUBLIC_URL) {
      logger.warn("R2_PUBLIC_URL is not set. Download links may be incorrect.");
      return "";
    }
    const key = generateR2Key(appId, platform, type, version);
    return `${env.R2_PUBLIC_URL}/${key}`;
  } else {
    const extension = getFileExtension(type);
    const filename = `${appId}_${platform}_${type}_${version}.${extension}`;
    return `/api/updates/download/${filename}`;
  }
}

export async function saveUpdateFile(
  file: File,
  appId: string,
  platform: string,
  type: UpdateType,
  version: string,
): Promise<{ buffer: ArrayBuffer }> {
  const buffer = await file.arrayBuffer();
  const body = new Uint8Array(buffer);
  logger.info("Saving update file for app: " + appId);

  if (isProduction) {
    if (!R2_BUCKET_NAME) {
      throw new Error("R2_BUCKET_NAME environment variable is not set for production.");
    }

    const key = generateR2Key(appId, platform, type, version);

    try {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: key,
          Body: body,
          ContentType:
            type === "BINARY" ? "application/vnd.android.package-archive" : "application/zip",
        }),
      );
      logger.info("R2 upload successful: " + key);
    } catch (error) {
      logger.error("R2 upload failed: " + (error instanceof Error ? error.message : error));
      throw new Error("Failed to upload file to R2 storage.");
    }
  } else {
    const extension = getFileExtension(type);
    const filename = `${appId}_${platform}_${type}_${version}.${extension}`;
    const filepath = join(UPDATES_DIR, filename);
    await writeFile(filepath, body);
  }

  return { buffer };
}

export async function getLocalFile(
  filename: string,
): Promise<{ file: Buffer; contentType: string } | null> {
  const filepath = join(UPDATES_DIR, filename);
  if (!existsSync(filepath)) return null;

  const file = await readFile(filepath);
  const contentType = filename.endsWith(".apk")
    ? "application/vnd.android.package-archive"
    : "application/zip";
  return { file, contentType };
}

export interface BuildInfo {
  version: string;
  key: string;
  size: number;
  lastModified: Date;
  downloadUrl: string;
}

export async function listBuildsFromR2(): Promise<BuildInfo[]> {
  try {
    const command = new ListObjectsV2Command({
      Bucket: R2_BUCKET_NAME,
      Prefix: R2_BUILDS_PREFIX,
    });

    const response = await s3Client.send(command);
    const builds: BuildInfo[] = [];

    if (response.Contents) {
      for (const object of response.Contents) {
        if (!object.Key) continue;

        const filename = object.Key.replace(R2_BUILDS_PREFIX, "");

        const versionMatch = filename.match(/app-release-([\d.]+)\.(apk|zip)/);
        if (versionMatch && versionMatch[1] && versionMatch[1] !== "latest") {
          const version = versionMatch[1];
          const extension = versionMatch[2];
          if (extension === "zip") {
            builds.push({
              version,
              key: object.Key,
              size: object.Size || 0,
              lastModified: object.LastModified || new Date(),
              downloadUrl: `${env.R2_PUBLIC_URL || ""}/${object.Key}`,
            });
          }
        }
      }
    }

    return builds.sort((a, b) => compareVersions(b.version, a.version));
  } catch (error) {
    logger.error("Failed to list builds from R2: " + (error instanceof Error ? error.message : error));
    return [];
  }
}

export async function getLatestBuildFromR2(): Promise<BuildInfo | null> {
  const builds = await listBuildsFromR2();
  return builds[0] ?? null;
}

export async function getBuildChecksum(key: string): Promise<string | null> {
  try {
    const command = new HeadObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
    });

    const response = await s3Client.send(command);
    return response.ChecksumSHA256 || null;
  } catch (error) {
    console.error("Failed to get build checksum:", error);
    return null;
  }
}
