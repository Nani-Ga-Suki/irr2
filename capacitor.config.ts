import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lexicon.dictionary.app',
  appName: 'Lexicon Dictionary',
  webDir: 'dist',
  android: {
    // Allow the WebView to render behind system bars
    backgroundColor: '#1a1a1a',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#00000000',
    },
  },
};

export default config;
