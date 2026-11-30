import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  checkSlidingWindowRateLimit,
  getClientIpFromHeaders,
  sanitizeBriefContext,
} from '../src/lib/apiSecurity';

type ReqWithBody = IncomingMessage & { body?: unknown };

async function readJsonBody(req: ReqWithBody): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function shouldFallbackToLite(error: unknown): boolean {
  const raw = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    raw.includes('503') ||
    raw.includes('unavailable') ||
    raw.includes('high demand') ||
    raw.includes('429') ||
    raw.includes('resource_exhausted')
  );
}

export default async function handler(req: ReqWithBody, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const clientIp = getClientIpFromHeaders(req.headers, req.socket?.remoteAddress);
    const rate = checkSlidingWindowRateLimit(`summarize:${clientIp}`, {
      maxRequests: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      sendJson(res, 429, {
        error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds}s before requesting another summary.`,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      sendJson(res, 503, {
        error: 'Gemini API key is missing. Set GEMINI_API_KEY in environment settings.',
      });
      return;
    }

    const body = await readJsonBody(req);
    const briefContext = body.briefContext;
    if (!briefContext || typeof briefContext !== 'object') {
      sendJson(res, 400, { error: 'Missing structured briefContext payload.' });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const safeContextJson = sanitizeBriefContext(briefContext);
    const contents = `Summarize this cross-border startup launch brief in plain, actionable language for a non-lawyer founder.\n\nGrounded dossier facts (JSON):\n${safeContextJson}`;
    const systemInstruction =
      'You are a concise regulatory advisor writing for a startup founder who is not a lawyer. ' +
      'Write 3 short paragraphs (max 190 words total): (1) Immediate regulatory & compliance path, ' +
      '(2) Tax, language & regional bloc impact on operations, (3) Critical "verify first" caveats from the dossiers. ' +
      'Strictly cite the source filename and section (e.g., tanzania.md §5, zambia.md §1) inline for every figure or regulator name. ' +
      'NEVER invent tax rates, agency names, treaty details, or facts not explicitly present in the provided JSON.';

    let usedModel = 'gemini-4-hydrogen';
    let response;
    try {
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (primaryErr) {
      if (!shouldFallbackToLite(primaryErr)) throw primaryErr;
      usedModel = 'gemini-3.1-flash-lite';
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config: { systemInstruction },
      });
    }

    const summary = response.text?.trim();
    if (!summary) {
      sendJson(res, 502, { error: 'Model returned an empty summary.' });
      return;
    }

    sendJson(res, 200, { summary, model: usedModel });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to generate summary';
    sendJson(res, 500, { error: message });
  }
}
