import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Nautilus Driver – Android app.
 *
 * The app opens the live driver pages from Vercel, so every web deploy
 * reaches drivers immediately. Native parts (background location) come
 * from the Capacitor plugins bundled into the app.
 */
const config: CapacitorConfig = {
  appId: "com.rovinjtaxitransfers.driver",
  appName: "Nautilus Driver",
  webDir: "mobile/www",
  server: {
    url: "https://nautilus-transfers.vercel.app/driver",
    cleartext: false,
    errorPath: "index.html",
  },
  android: {
    // Keeps background location updates flowing past 5 minutes
    // (see @capacitor-community/background-geolocation README).
    useLegacyBridge: true,
  },
};

export default config;
