import {
  CLOUD_ENV_ID,
  CLOUD_STORAGE_BUCKET,
  CLOUD_STORAGE_ROOT,
  CLOUD_PUBLIC_ASSET_BASE
} from "@/config/cloud";

const CLOUD_ASSET_ROOT = `${CLOUD_STORAGE_ROOT}/source-assets`;
const CLOUD_FILE_PREFIX = `cloud://${CLOUD_ENV_ID}.${CLOUD_STORAGE_BUCKET}/`;
const ORIGINAL_AUDIO_PREFIX = `${CLOUD_FILE_PREFIX}${CLOUD_ASSET_ROOT}/audio-original/`;
const LEGACY_FILE_PREFIX = "cloud://cloud1-d5gbtry8n16a02de8.636c-cloud1-d5gbtry8n16a02de8-1459600856/";
const LEGACY_ASSET_ROOT = `${LEGACY_FILE_PREFIX}${CLOUD_ASSET_ROOT}/`;

export function highResolutionAsset(path: string): string {
  if (!path) return path;
  const spokenAudio = packagedAudioPath(path);
  if (spokenAudio) return spokenAudio;
  for (const prefix of [LEGACY_ASSET_ROOT, `${CLOUD_FILE_PREFIX}${CLOUD_ASSET_ROOT}/`]) {
    if (path.startsWith(prefix)) {
      const relative = path.slice(prefix.length);
      if (/^(?:books|topic-icons|cartown-logos)-original\/[a-zA-Z0-9/_-]+\.(?:jpg|png)$/.test(relative)) {
        return `${CLOUD_PUBLIC_ASSET_BASE}/${relative}`;
      }
    }
  }
  if (path.startsWith("cloud://") || /^https?:\/\//i.test(path)) {
    return path;
  }

  const cloudPath = originalAssetPath(path);
  // #ifdef H5
  // The web build serves original images itself; CloudBase file IDs require wx.cloud.
  if (typeof window !== "undefined" && cloudPath && /\.(?:png|jpe?g|webp|svg)$/i.test(path)) {
    return `/static/${cloudPath.replace(/^(books|topic-icons|cartown-logos)-original\//, "$1/")}`;
  }
  // #endif
  return cloudPath ? `${CLOUD_PUBLIC_ASSET_BASE}/${cloudPath}` : path;
}

export function isCloudAsset(path: string): boolean {
  return path.startsWith(CLOUD_FILE_PREFIX) || path.startsWith(LEGACY_FILE_PREFIX);
}

function packagedAudioPath(path: string): string | undefined {
  // Saved read-along sessions may still refer to the old CloudBase files.
  const audioPrefix = [ORIGINAL_AUDIO_PREFIX, `${LEGACY_ASSET_ROOT}audio-original/`, `${CLOUD_PUBLIC_ASSET_BASE}/audio-original/`].find(prefix => path.startsWith(prefix));
  const original = audioPrefix
    ? path.slice(audioPrefix.length)
    : path.replace(/^[\\/]+/, "").replace(/\\/g, "/").match(/^static\/audio\/(.+)$/)?.[1];
  if (!original) return;
  if (/^phrases\/[a-f0-9]{8}\.mp3$/i.test(original)) {
    return `/pkg-phrases/static/audio/${original}`;
  }
  if (/^(?:words\/[a-z0-9-]+|[a-z-]+\/page\d{2})\.(?:wav|mp3)$/i.test(original)) {
    return `/pkg-speaking/static/audio/library/${original.replace(/\.wav$/i, ".mp3")}`;
  }
}

function originalAssetPath(path: string): string | null {
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "");

  const bookMatch = normalized.match(/^static\/books\/([^/]+)\/([^/]+)\.(?:jpe?g|webp)$/i);
  if (bookMatch) {
    return `books-original/${bookMatch[1]}/${bookMatch[2]}.jpg`;
  }

  const topicMatch = normalized.match(/^static\/topic-icons\/(flags|maps|vehicles)\/([^/]+)\.(?:png|webp|svg)$/i);
  if (topicMatch) {
    return `topic-icons-original/${topicMatch[1]}/${topicMatch[2]}.png`;
  }

  const logoMatch = normalized.match(/^static\/cartown-logos\/([^/]+)\.(?:png|webp)$/i);
  if (logoMatch) {
    return `cartown-logos-original/${logoMatch[1]}.png`;
  }

  return null;
}
