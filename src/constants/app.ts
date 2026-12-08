import Constants from "expo-constants";

export const APP_NAME = "Мій адвокат";
export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.1";

export const APP_INFO = {
  name: APP_NAME,
  version: APP_VERSION,
} as const;
