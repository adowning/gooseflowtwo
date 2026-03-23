import { LiveUpdate } from "@capawesome/capacitor-live-update";

export const getCurrentBundle = async () => {
  const result = await LiveUpdate.getCurrentBundle();
  return result.bundleId;
};

export const getCustomId = async () => {
  const result = await LiveUpdate.getCustomId();
  return result.customId;
};

export const getDeviceId = async () => {
  const result = await LiveUpdate.getDeviceId();
  return result.deviceId;
};
export const fetchLatestBundle = async () => {
  await LiveUpdate.fetchLatestBundle();
};
export const getNextBundle = async () => {
  const result = await LiveUpdate.getNextBundle();
  return result.bundleId;
};

export const getVersionCode = async () => {
  const result = await LiveUpdate.getVersionCode();
  return result.versionCode;
};

export const getVersionName = async () => {
  const result = await LiveUpdate.getVersionName();
  return result.versionName;
};

export const reload = async () => {
  await LiveUpdate.reload();
};

export const sync = async () => {
  const result = await LiveUpdate.sync({
    channel: "production-5",
  });
  return result.nextBundleId;
};

const downloadBundle = async (url: string, bundleId: string) => {
  await LiveUpdate.downloadBundle({ url, bundleId });
};
// https://apkfiles.cashflowcasino.com/builds/app-release-1.0.8.apk
export const doUpdate = async () => {
  const { bundleId: latestBundleId } = await LiveUpdate.fetchLatestBundle({
    channel: "production-5",
  });
  console.log(latestBundleId);
  if (latestBundleId === null) return;
  console.log(`https://apkfiles.cashflowcasino.com/builds/app-release-${latestBundleId}.apk`);
  const url = `https://apkfiles.cashflowcasino.com/builds/app-release-${latestBundleId}.apk`;
  await downloadBundle(url, latestBundleId);
  await reload();
};

export const isNewBundleAvailable = async () => {
  const { bundleId: latestBundleId, downloadUrl } = await LiveUpdate.fetchLatestBundle({
    channel: "production-5",
  });
  console.log(downloadUrl);
  console.log(latestBundleId);
  if (latestBundleId) {
    const { bundleId: currentBundleId } = await LiveUpdate.getCurrentBundle();
    return latestBundleId !== currentBundleId;
  } else {
    return false;
  }
};

// import { Capacitor, registerPlugin } from '@capacitor/core';
// import { apiClient } from './orpc';

// type Platform = 'android' | 'ios' | 'web';

// export interface CapacitorUpdater {
//     getAppInfo(): Promise<{ appId: string; currentVersion: string; platform: string }>;
//     download(options: { url: string }): Promise<{ path: string }>;
//     applyUpdate(options: { path: string }): Promise<void>;
// }

// /**
//  * Lazily registers the native plugin only when actually needed.
//  * This avoids crashing the web platform where the native bridge is unavailable.
//  */
// let _customUpdater: CapacitorUpdater | null = null;
// function getCustomUpdater(): CapacitorUpdater {
//     if (!_customUpdater) {
//         _customUpdater = registerPlugin<CapacitorUpdater>('CustomUpdater');
//     }
//     return _customUpdater;
// }

// export async function checkAndApplyBackgroundUpdate(): Promise<void> {
//     if (!Capacitor.isNativePlatform()) {
//         console.log('[updater] Skipping update check — not running on a native platform.');
//         return;
//     }

//     try {
//         const CustomUpdater = getCustomUpdater();
//         const appInfo = await CustomUpdater.getAppInfo();
//         const result = await apiClient.updater.check({
//             appId: appInfo.appId,
//             currentVersion: appInfo.currentVersion,
//             platform: appInfo.platform.toLowerCase() as Platform,
//             updateType: 'OTA'
//         });

//         if (result.hasUpdate && result.downloadUrl) {
//             console.log(`[updater] Downloading update ${result.version}...`);

//             const { path } = await CustomUpdater.download({ url: result.downloadUrl });

//             await CustomUpdater.applyUpdate({ path });

//             window.location.reload();
//         } else {
//             console.log('[updater] App is up to date.');
//         }
//     } catch (error) {
//         console.error('[updater] Background update failed:', error);
//     }
// }
