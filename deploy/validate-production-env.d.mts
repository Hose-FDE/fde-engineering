export type ProductionEnvInput = {
  APP_SESSION_SECRET?: string | undefined;
  APP_CONFIG_ENCRYPTION_KEY?: string | undefined;
  APP_COOKIE_SECURE?: boolean | string | undefined;
  PUBLIC_BASE_URL?: string | undefined;
};

export function validateProductionEnv(raw: ProductionEnvInput): void;
