export const CLOUD_ENV_ID = "run-ride-env-d1gliznpvc4790921";

export const CLOUD_STORAGE_BUCKET = "7275-run-ride-env-d1gliznpvc4790921-1301075625";

export const CLOUD_RESOURCE_APP_ID = "wx64b44be23b308b14";

export const CLOUD_NAMESPACE = "cartown-english";

export const CLOUD_STORAGE_ROOT = "apps/" + CLOUD_NAMESPACE;

// This bucket already permits public reads. Only published teaching images use it.
export const CLOUD_PUBLIC_ASSET_BASE = `https://${CLOUD_STORAGE_BUCKET}.tcb.qcloud.la/${CLOUD_STORAGE_ROOT}/source-assets`;

export const CLOUD_COLLECTIONS = {
  assets: "cartown_assets",
  books: "cartown_books",
  lessons: "cartown_lessons",
  progress: "cartown_progress"
} as const;

export const CLOUD_FUNCTION_PREFIX = "cartown_";
