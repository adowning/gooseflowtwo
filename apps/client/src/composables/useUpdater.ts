import { Capacitor, registerPlugin } from "@capacitor/core";
import { onMounted, onUnmounted, readonly, ref, watch } from "vue";
import { apiClient } from "@/libs/orpc";

export interface MyUpdaterPlugin {
  downloadUpdate(options: { url: string }): Promise<{ path: string }>;
  saveBlob(options: { data: string }): Promise<{ path: string }>;
  applyUpdate(options: { path: string }): Promise<{ success: boolean; targetDir: string }>;
}

const MyUpdater = registerPlugin<MyUpdaterPlugin>("MyUpdater");

// --- Types (mirroring the backend schemas) ---
type UpdateType = "BINARY" | "OTA";

interface AppVersion {
  version: string;
  platform: string;
  updateType: UpdateType;
  downloadUrl: string;
  changelog: string[];
  mandatory: boolean;
  releaseDate: string;
  fileSize: number;
  checksum: string;
}

interface UpdateCheckParams {
  appId: string;
  platform: "android" | "ios" | "web";
  currentVersion: string;
  // The base URL of your update server API
  serverUrl: string;
}

type UpdateStatus = "idle" | "checking" | "available" | "downloading" | "ready" | "error";

// --- The Composable ---

export function useUpdater(params: UpdateCheckParams) {
  // --- Reactive State ---
  const status = ref<UpdateStatus>("idle");
  const updateInfo = ref<AppVersion | null>(null);
  const downloadProgress = ref(0);
  const error = ref<string | null>(null);
  const downloadedPath = ref<string | null>(null);

  let checkInterval: number | null = null;

  // --- Private Functions ---

  /**
   * Performs the actual API call to check for an update.
   * It checks for both OTA and BINARY updates and prioritizes mandatory BINARY updates.
   */
  const _performCheck = async () => {
    if (status.value === "checking" || status.value === "downloading") return;

    status.value = "checking";
    error.value = null;

    try {
      // First check for a mandatory BINARY update
      let result = await apiClient.updater.check({
        appId: params.appId,
        platform: params.platform as "android" | "ios" | "web",
        currentVersion: params.currentVersion,
        updateType: "BINARY",
      });

      // If no BINARY update is found, check for OTA updates
      if (!result.hasUpdate) {
        result = await apiClient.updater.check({
          appId: params.appId,
          platform: params.platform as "android" | "ios" | "web",
          currentVersion: params.currentVersion,
          updateType: "OTA",
        });
      }

      if (result.hasUpdate && result.version) {
        updateInfo.value = {
          version: result.version,
          platform: result.platform as string,
          updateType: result.updateType as UpdateType,
          downloadUrl: result.downloadUrl as string,
          changelog: result.changelog as string[],
          mandatory: result.mandatory as boolean,
          releaseDate: result.releaseDate as unknown as string,
          fileSize: result.fileSize as number,
          checksum: result.checksum as string,
        };
        status.value = "available";
      } else {
        status.value = "idle";
      }
    } catch (e) {
      console.error("Update check failed:", e);
      error.value = e instanceof Error ? e.message : String(e);
      status.value = "error";
    }
  };

  /**
   * Downloads the update file from the server.
   */
  const downloadUpdate = async () => {
    if (!updateInfo.value) return;

    status.value = "downloading";
    downloadProgress.value = 0;
    console.log(`Downloading update from ${updateInfo.value.downloadUrl}`);

    try {
      if (Capacitor.isNativePlatform()) {
        const { path } = await MyUpdater.downloadUpdate({
          url: updateInfo.value.downloadUrl,
        });
        downloadedPath.value = path;
        console.log(`Update downloaded correctly by native plugin to: ${path}`);
      } else {
        const response = await fetch(updateInfo.value.downloadUrl);
        if (!response.ok) {
          throw new Error(`Server responded with status ${response.status}`);
        }

        const blob = await response.blob();
        console.log(`Update downloaded successfully to memory. Size: ${blob.size} bytes`);
      }

      status.value = "ready";
      downloadProgress.value = 100;
    } catch (e) {
      console.error("Download failed:", e);
      error.value = "Failed to download the update file.";
      status.value = "error";
    }
  };

  /**
   * Triggers the installation of the downloaded update.
   */
  const applyUpdate = async () => {
    if (!updateInfo.value) return;

    console.log(`Applying update v${updateInfo.value.version}`);

    try {
      if (updateInfo.value.updateType === "BINARY") {
        // The mobile OS will handle the APK installation prompt.
        window.location.href = updateInfo.value.downloadUrl;
      } else if (updateInfo.value.updateType === "OTA") {
        if (Capacitor.isNativePlatform() && downloadedPath.value) {
          await MyUpdater.applyUpdate({ path: downloadedPath.value });
          alert("Update extracted successfully, restarting app!");
          window.location.reload();
        } else {
          alert("Web update applied! The application will now reload.");
          window.location.reload();
        }
      }
    } catch (e) {
      console.error("Apply update failed:", e);
      error.value = "Failed to apply the update.";
      status.value = "error";
    }
  };

  // --- Lifecycle and Background Logic ---

  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      console.log("App brought to foreground, checking for updates.");
      _performCheck();
    }
  };

  onMounted(() => {
    if (params.platform !== "android") return;

    // Check for updates immediately when the app loads
    _performCheck();

    // Set up a periodic check every 15 minutes
    if (typeof window !== "undefined") {
      (checkInterval as unknown as number) = window.setInterval(_performCheck, 15 * 60 * 1000);
    }

    // Add event listener to check when the app is brought to the foreground
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
  });

  onUnmounted(() => {
    // Clean up the interval and event listener when the component is unmounted
    if (checkInterval) {
      clearInterval(checkInterval);
    }
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  });

  const clearError = () => {
    error.value = null;
    if (status.value === "error") {
      status.value = "idle";
    }
  };

  // Automatically clear errors after 5 seconds
  watch(error, (newVal, _oldVal, onCleanup) => {
    if (newVal) {
      const timer = setTimeout(clearError, 5000);
      onCleanup(() => clearTimeout(timer));
    }
  });

  // --- Exposed Interface ---
  return {
    status: readonly(status),
    updateInfo: readonly(updateInfo),
    downloadProgress: readonly(downloadProgress),
    error: readonly(error),
    checkForUpdate: _performCheck,
    downloadUpdate,
    applyUpdate,
    clearError,
  };
}
