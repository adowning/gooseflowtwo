import * as crypto from "node:crypto";
import { env } from "@cashflow/core/config/server.env";
import { ORPCError } from "@orpc/server";
import { authed, o, publicProcedure } from "../../libs/context";
import {
  type AppVersion,
  BundlesLatestParamsSchema,
  CheckUpdateRequestSchema,
  DownloadLocalFileParamsSchema,
} from "./updater.schema";
import * as service from "./updater.service";
import { logger } from "../../utils/logger";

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

const checkUpdate = publicProcedure
  .route({ method: "POST", path: "/rpc/updater/check" })
  .input(CheckUpdateRequestSchema)
  .handler(async ({ input }) => {
    try {
      const { currentVersion, platform, appId, updateType } = input;

      const metadata = await service.loadMetadata();
      const appVersions = metadata[appId]?.[platform] || [];
      const latestVersion = service.getLatestVersion(appVersions, updateType);

      if (!latestVersion) {
        return { hasUpdate: false as const };
      }

      const hasUpdate = compareVersions(latestVersion.version, currentVersion) > 0;

      if (!hasUpdate) {
        return { hasUpdate: false as const };
      }

      return {
        hasUpdate: true as const,
        version: latestVersion.version,
        platform: latestVersion.platform,
        updateType: latestVersion.updateType,
        downloadUrl: latestVersion.downloadUrl,
        changelog: latestVersion.changelog,
        mandatory: latestVersion.mandatory,
        releaseDate: latestVersion.releaseDate,
        fileSize: latestVersion.fileSize,
        checksum: latestVersion.checksum,
      };
    } catch (error) {
      logger.error("Error checking for updates: " + (error instanceof Error ? error.message : error));
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Failed to check for updates",
      });
    }
  });

const uploadUpdate = authed
  .route({ method: "POST", path: "/v1/apps/updater/upload" })
  .handler(async ({ context }) => {
    try {
      if (!context.request) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Request not available in context",
        });
      }

      const formData = await context.request.formData();
      const file = formData.get("file");
      const appId = formData.get("appId")?.toString();
      const platform = formData.get("platform")?.toString();
      const version = formData.get("version")?.toString();
      const updateTypeRaw = formData.get("updateType")?.toString();
      const changelogRaw = formData.get("changelog")?.toString() || "[]";
      const mandatoryRaw = formData.get("mandatory")?.toString() === "true";

      if (!(file instanceof File) || !appId || !platform || !version || !updateTypeRaw) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Missing required parameters",
        });
      }

      const updateType = updateTypeRaw as AppVersion["updateType"];

      let changelog: string[] = [];
      try {
        const parsed = JSON.parse(changelogRaw);
        if (Array.isArray(parsed)) {
          changelog = parsed.filter((item: unknown): item is string => typeof item === "string");
        }
      } catch {
        logger.warn("Failed to parse changelog, using empty array");
      }

      const { buffer } = await service.saveUpdateFile(file, appId, platform, updateType, version);
      const checksum = crypto.createHash("sha256").update(new Uint8Array(buffer)).digest("hex");

      const metadata = await service.loadMetadata();
      if (!metadata[appId]) metadata[appId] = {};
      if (!metadata[appId][platform]) metadata[appId][platform] = [];

      const newVersion: AppVersion = {
        id: Date.now(),
        appId,
        version,
        platform: platform as AppVersion["platform"],
        updateType,
        downloadUrl: service.generateDownloadUrl(appId, platform, updateType, version),
        changelog,
        mandatory: mandatoryRaw,
        releaseDate: new Date(),
        fileSize: buffer.byteLength,
        checksum,
      };

      metadata[appId][platform] = metadata[appId][platform].filter(
        (v) => !(v.version === version && v.updateType === updateType),
      );
      metadata[appId][platform].push(newVersion);

      await service.saveMetadata(metadata);

      return {
        success: true,
        message: "Update uploaded successfully",
        version: newVersion,
      };
    } catch (error) {
      logger.error("Error uploading update: " + (error instanceof Error ? error.message : error));
      if (error instanceof ORPCError) throw error;
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: error instanceof Error ? error.message : "Failed to upload update",
      });
    }
  });

const downloadLocalUpdate = publicProcedure
  .route({ method: "GET", path: "/v1/apps/updater/download/:filename" })
  .input(DownloadLocalFileParamsSchema)
  .handler(async ({ input }) => {
    if (env.NODE_ENV === "production") {
      throw new ORPCError("NOT_FOUND", { message: "Not Found" });
    }

    try {
      const { filename } = input;
      const result = await service.getLocalFile(filename);

      if (!result) {
        throw new ORPCError("NOT_FOUND", { message: "File not found" });
      }

      return new Response(new Uint8Array(result.file), {
        headers: {
          "Content-Type": result.contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": result.file.length.toString(),
        },
      });
    } catch (error) {
      logger.error("Error downloading update: " + (error instanceof Error ? error.message : error));
      if (error instanceof ORPCError) throw error;
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Failed to download file",
      });
    }
  });

const bundlesLatest = publicProcedure
  .route({ method: "GET", path: "/v1/apps/updater/bundles/latest" })
  .input(BundlesLatestParamsSchema)
  .handler(async ({ input }) => {
    try {
      const { appVersionCode } = input;

      let latestBuild: service.BuildInfo | null = null;
      try {
        latestBuild = await service.getLatestBuildFromR2();
      } catch (r2Error) {
        logger.warn("R2 lookup failed, falling back to metadata: " + (r2Error instanceof Error ? r2Error.message : r2Error));
      }
      if (latestBuild) {
        const versionParts = latestBuild.version.split(".").map(Number);
        const latestVersionCode =
          (versionParts[0] || 0) * 10000 + (versionParts[1] || 0) * 100 + (versionParts[2] || 0);

        if (latestVersionCode > appVersionCode) {
          const checksum = await service.getBuildChecksum(latestBuild.key).catch(() => null);
          return {
            artifactType: "zip" as const,
            bundleId: latestBuild.version,
            url: latestBuild.downloadUrl,
            checksum: checksum ?? undefined,
          };
        }
      }

      return {
        artifactType: "zip" as const,
        bundleId: null,
      };
    } catch (error) {
      logger.error("Error checking for bundle update: " + (error instanceof Error ? error.message : error));
      return {
        artifactType: "zip" as const,
        bundleId: null,
      };
    }
  });

export const updaterRouter = o.router({
  check: checkUpdate,
  upload: uploadUpdate,
  download: downloadLocalUpdate,
  versions: bundlesLatest,
});
