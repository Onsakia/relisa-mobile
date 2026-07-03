import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.eccarbon.survey',
  appName: 'EC Carbon Survey',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
  android: {
    buildOptions: {
      keystorePath: 'ec-carbon-survey.keystore',
      keystoreAlias: 'eccarbon',
    },
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#0A0E0A',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: true,
      spinnerColor: '#8C9A7A',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0A0E0A',
    },
  },
};

export default config;
