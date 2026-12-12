export type LogLevel = "info" | "warn" | "error";

export interface DiagnosticLogEntry {
  level: LogLevel;
  tag: string;
  message: string;
  detail?: string;
  timestamp: number;
}

interface RealtimeLogManagerLike {
  info?: (...args: unknown[]) => void;
  warn?: (...args: unknown[]) => void;
  error?: (...args: unknown[]) => void;
}

const MAX_LOG_ENTRIES = 60;
const recentLogs: DiagnosticLogEntry[] = [];

function getRealtimeLogger(): RealtimeLogManagerLike | undefined {
  const runtime = globalThis as { wx?: { getRealtimeLogManager?: () => RealtimeLogManagerLike } };
  try {
    return runtime.wx?.getRealtimeLogManager?.();
  } catch {
    return undefined;
  }
}

function serializeDetail(detail: unknown): string | undefined {
  if (detail === undefined || detail === null) return undefined;
  if (detail instanceof Error) return detail.stack || detail.message;
  if (typeof detail === "string") return detail.slice(0, 400);
  try {
    return JSON.stringify(detail).slice(0, 400);
  } catch {
    return String(detail).slice(0, 400);
  }
}

function appendLog(level: LogLevel, tag: string, message: string, detail?: unknown): void {
  const serialized = serializeDetail(detail);
  const entry: DiagnosticLogEntry = {
    level,
    tag,
    message,
    ...(serialized ? { detail: serialized } : {}),
    timestamp: Date.now()
  };

  recentLogs.push(entry);
  if (recentLogs.length > MAX_LOG_ENTRIES) {
    recentLogs.splice(0, recentLogs.length - MAX_LOG_ENTRIES);
  }

  const realtime = getRealtimeLogger();
  try {
    realtime?.[level]?.(`[${tag}] ${message}`, serialized ?? "");
  } catch {
    // Never allow diagnostic logging failures to interrupt user flows.
  }

  if (level === "error") {
    console.error(`[${tag}] ${message}`, serialized ?? "");
  } else if (level === "warn") {
    console.warn(`[${tag}] ${message}`, serialized ?? "");
  }
}

export function logInfo(tag: string, message: string, detail?: unknown): void {
  appendLog("info", tag, message, detail);
}

export function logWarn(tag: string, message: string, detail?: unknown): void {
  appendLog("warn", tag, message, detail);
}

export function logError(tag: string, message: string, error?: unknown): void {
  appendLog("error", tag, message, error);
}

export function getRecentLogs(): DiagnosticLogEntry[] {
  return [...recentLogs];
}

export function clearRecentLogs(): void {
  recentLogs.length = 0;
}
