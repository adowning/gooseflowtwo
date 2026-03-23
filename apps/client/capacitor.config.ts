import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.futex.cashflow",
  appName: "Cashflow",
  webDir: "dist",
  plugins: {
    LiveUpdate: {
      appId: "updater",
      autoBlockRolledBackBundles: undefined,
      autoDeleteBundles: undefined,
      autoUpdateStrategy: "background",
      defaultChannel: "production",
      httpTimeout: undefined,
      publicKey:
        "-----BEGIN PUBLIC KEY-----MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDDodf1SD0OOn6hIlDuKBza0Ed0OqtwyVJwiyjmE9BJaZ7y8ZUfcF+SKmd0l2cDPM45XIg2tAFux5n29uoKyHwSt+6tCi5CJA5Z1/1eZruRRqABLonV77KS3HUtvOgqRLDnKSV89dYZkM++NwmzOPgIF422mvc+VukcVOBfc8/AHQIDAQAB-----END PUBLIC KEY-----",
      readyTimeout: 10000,
      serverDomain: "api.cashflowcasino.com",
    },
  },
};

const devServerUrl = process.env.CAP_DEV_SERVER_URL;
if (devServerUrl) {
  config.server = {
    url: devServerUrl,
    cleartext: true, // Required for HTTP local IP
  };
}

export default config;
