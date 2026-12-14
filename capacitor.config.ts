import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hackmart.simulator',
  appName: 'Hacker Card Market Simulator',
  webDir: 'dist',
  android: { allowMixedContent: false }
};

export default config;
