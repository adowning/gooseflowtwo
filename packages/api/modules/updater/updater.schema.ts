import { z } from "zod";

/**
 * Update type - BINARY for full APK, OTA for incremental updates
 */
export const UpdateTypeSchema = z.enum(["BINARY", "OTA"]);
export type UpdateType = z.infer<typeof UpdateTypeSchema>;

/**
 * Platform type
 */
export const PlatformSchema = z.enum(["android", "ios", "web"]);
export type Platform = z.infer<typeof PlatformSchema>;

/**
 * App version information
 */
export const AppVersionSchema = z.object({
  id: z.number(),
  appId: z.string(),
  version: z.string(),
  platform: PlatformSchema,
  updateType: UpdateTypeSchema,
  downloadUrl: z.string(),
  changelog: z.array(z.string()),
  mandatory: z.boolean(),
  releaseDate: z.date(),
  fileSize: z.number(),
  checksum: z.string(),
});
export type AppVersion = z.infer<typeof AppVersionSchema>;

/**
 * Check update request
 */
export const CheckUpdateRequestSchema = z.object({
  appId: z.string(),
  currentVersion: z.string(),
  platform: PlatformSchema,
  updateType: UpdateTypeSchema,
});
export type CheckUpdateRequest = z.infer<typeof CheckUpdateRequestSchema>;

/**
 * Check update response (no update available)
 */
export const NoUpdateResponseSchema = z.object({
  hasUpdate: z.literal(false),
});

/**
 * Check update response (update available)
 */
export const UpdateAvailableResponseSchema = z.object({
  hasUpdate: z.literal(true),
  version: z.string(),
  platform: PlatformSchema,
  updateType: UpdateTypeSchema,
  downloadUrl: z.string(),
  changelog: z.array(z.string()),
  mandatory: z.boolean(),
  releaseDate: z.date(),
  fileSize: z.number(),
  checksum: z.string(),
});

/**
 * Union type for check update response
 */
export const CheckUpdateResponseSchema = z.union([
  NoUpdateResponseSchema,
  UpdateAvailableResponseSchema,
]);
export type CheckUpdateResponse = z.infer<typeof CheckUpdateResponseSchema>;

/**
 * Upload update request (form data)
 */
export const UploadUpdateFormSchema = z.object({
  file: z.instanceof(File),
  appId: z.string(),
  platform: PlatformSchema,
  version: z.string(),
  updateType: UpdateTypeSchema,
  changelog: z.string().optional(), // JSON string array
  mandatory: z.enum(["true", "false"]).optional(),
});
export type UploadUpdateForm = z.infer<typeof UploadUpdateFormSchema>;

/**
 * Upload update response
 */
export const UploadUpdateResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  version: AppVersionSchema,
});
export type UploadUpdateResponse = z.infer<typeof UploadUpdateResponseSchema>;

/**
 * List versions request params
 */
export const ListVersionsParamsSchema = z.object({
  appId: z.string(),
  platform: PlatformSchema,
});
export type ListVersionsParams = z.infer<typeof ListVersionsParamsSchema>;

/**
 * List versions response
 */
export const ListVersionsResponseSchema = z.object({
  appId: z.string(),
  platform: PlatformSchema,
  versions: z.array(AppVersionSchema),
});
export type ListVersionsResponse = z.infer<typeof ListVersionsResponseSchema>;

/**
 * Download local file params
 */
export const DownloadLocalFileParamsSchema = z.object({
  filename: z.string(),
});
export type DownloadLocalFileParams = z.infer<typeof DownloadLocalFileParamsSchema>;

export const BundlesLatestParamsSchema = z.object({
  appVersionCode: z.coerce.number(),
  appVersionName: z.string(),
  bundleId: z.string().optional(),
  channelName: z.string(),
  customId: z.string().optional(),
  deviceId: z.string(),
  osVersion: z.coerce.number(),
  platform: z.coerce.number(),
  pluginVersion: z.string(),
});
export type BundlesLatestParams = z.infer<typeof BundlesLatestParamsSchema>;

/**
 * Metadata structure stored in metadata.json
 */
export const MetadataSchema = z.record(
  z.string(), // appId
  z.record(
    z.string(), // platform
    z.array(AppVersionSchema),
  ),
);
export type Metadata = z.infer<typeof MetadataSchema>;
