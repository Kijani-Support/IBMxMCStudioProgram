/**
 * Server-side rate limiting and input sanitization utilities shared between
 * Express (server.ts) and Vercel serverless routes (api/*.ts).
 */

export const MAX_CHAT_MESSAGES = 20;
export const MAX_CHAT_MESSAGE_CHARS = 4000;
export const MAX_BRIEF_CONTEXT_BYTES = 32 * 1024;
export const MAX_UPLOAD_FILES = 20;
export const MAX_UPLOAD_FILE_BYTES = 256 * 1024;

interface RateEntry {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateEntry>();

export function checkSlidingWindowRateLimit(
  clientKey: string,
  options: { maxRequests?: number; windowMs?: number; nowMs?: number } = {},
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const maxRequests = options.maxRequests ?? 30;
  const windowMs = options.windowMs ?? 60_000;
  const nowMs = options.nowMs ?? Date.now();
  const cutoff = nowMs - windowMs;

  const entry = rateBuckets.get(clientKey) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    rateBuckets.set(clientKey, entry);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  entry.timestamps.push(nowMs);
  rateBuckets.set(clientKey, entry);

  // Periodic map pruning for long-lived server instances
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      const active = v.timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        rateBuckets.delete(k);
      } else {
        v.timestamps = active;
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function stripControlChars(input: string): string {
  // Keep \t (0x09), \n (0x0A), \r (0x0D); strip other ASCII C0/DEL control chars
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

export function sanitizeBriefContext(briefContext: unknown): string {
  const cleaned = sanitizeUnknownValue(briefContext, 0);
  const serialized = JSON.stringify(cleaned ?? {}, null, 2);
  if (serialized.length <= MAX_BRIEF_CONTEXT_BYTES) {
    return serialized;
  }
  return `${serialized.slice(0, MAX_BRIEF_CONTEXT_BYTES)}\n... [truncated]`;
}

function sanitizeUnknownValue(val: unknown, depth: number): unknown {
  if (depth > 6) return '[depth-limit]';
  if (typeof val === 'string') {
    return stripControlChars(val).slice(0, 1500);
  }
  if (typeof val === 'number' || typeof val === 'boolean' || val === null) {
    return val;
  }
  if (Array.isArray(val)) {
    return val.slice(0, 40).map((item) => sanitizeUnknownValue(item, depth + 1));
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    const entries = Object.entries(val as Record<string, unknown>).slice(0, 30);
    for (const [k, v] of entries) {
      out[stripControlChars(k).slice(0, 64)] = sanitizeUnknownValue(v, depth + 1);
    }
    return out;
  }
  return undefined;
}

export function sanitizeChatMessages(
  messages: Array<{ role?: string; text?: unknown }>,
): Array<{ role: 'user' | 'model'; text: string }> {
  return messages
    .slice(-MAX_CHAT_MESSAGES)
    .map((m) => ({
      role: (m.role === 'model' ? 'model' : 'user') as 'user' | 'model',
      text: stripControlChars(String(m.text ?? '')).slice(0, MAX_CHAT_MESSAGE_CHARS).trim(),
    }))
    .filter((m) => m.text.length > 0);
}

export function getClientIpFromHeaders(
  headers: Record<string, string | string[] | undefined>,
  fallbackIp?: string | null,
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  return fallbackIp || 'unknown';
}
