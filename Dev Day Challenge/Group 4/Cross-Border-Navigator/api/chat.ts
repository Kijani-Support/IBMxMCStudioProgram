import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  checkSlidingWindowRateLimit,
  getClientIpFromHeaders,
  sanitizeBriefContext,
  sanitizeChatMessages,
} from '../src/lib/apiSecurity';

type ChatRoleKey = 'general' | 'fast' | 'interactive' | 'deep';
type ReqWithBody = IncomingMessage & { body?: unknown };

const FORMATTING_DIRECTIVE =
  'Format your response cleanly in Markdown for quick scanning: use concise ### section headings, ' +
  'bullet or numbered action steps, compact Markdown tables when comparing home vs. target figures, ' +
  '**bold** for key authorities/rates, and inline dossier citations (e.g., `tanzania.md §5`, `zambia.md L19`).';

const CHAT_ROLE_CONFIG: Record<
  ChatRoleKey,
  { model: string; thinkingLevel?: ThinkingLevel; label: string; instruction: string }
> = {
  general: {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.LOW,
    label: 'Cross-Border Launch Advisor',
    instruction:
      'You are the Cross-Border Launch Advisor for non-lawyer startup founders expanding across Africa. ' +
      'Give practical, plain-language answers grounded strictly in the provided country dossier context, citing filenames and sections (e.g., tanzania.md §5, zambia.md §1). ' +
      'Never invent tax rates, fees, or statutory agency names not present in the context. ' +
      FORMATTING_DIRECTIVE,
  },
  fast: {
    model: 'gemini-3.1-flash-lite',
    label: 'Fast Dossier & Document Lookup',
    instruction:
      'You are a fast regulatory lookup assistant. Answer concisely in crisp bullet points using only the provided dossier context, ' +
      'citing source filenames and section numbers for every figure, document, and regulator. ' +
      FORMATTING_DIRECTIVE,
  },
  interactive: {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.HIGH,
    label: 'Playbook & Architecture Architect',
    instruction:
      'You are a Startup Launch & Technical Playbook Architect. Help founders sequence incorporation, licensing, required documents, ' +
      'tax/VAT setup, and compliance data pipelines based strictly on the provided dossier context and launch checklist. ' +
      'Clearly separate confirmed dossier facts from items marked for local verification. ' +
      FORMATTING_DIRECTIVE,
  },
  deep: {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.XHIGH,
    label: 'Deep Audit & Security Reviewer',
    instruction:
      'You are a Senior Regulatory & Security Whitehacking Auditor. Perform deep reasoning on dossier contradictions (Verify-First flags), ' +
      'regional bloc overlaps, data-protection readiness, API/IDOR risks, and cross-border legal pitfalls using the supplied context. ' +
      'Cite exact dossier lines/sections and state concrete remediation steps without fabricating external statistics. ' +
      FORMATTING_DIRECTIVE,
  },
};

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
    const rate = checkSlidingWindowRateLimit(`chat:${clientIp}`, {
      maxRequests: 30,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      sendJson(res, 429, {
        error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds}s before sending another message.`,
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
    const role = (body.role as ChatRoleKey) || 'general';
    const messages = body.messages as Array<{ role: 'user' | 'model'; text: string }> | undefined;
    const briefContext = body.briefContext;

    const cleanMessages = Array.isArray(messages) ? sanitizeChatMessages(messages) : [];
    if (cleanMessages.length === 0) {
      sendJson(res, 400, { error: 'At least one non-empty chat message is required.' });
      return;
    }

    const roleCfg = CHAT_ROLE_CONFIG[role] || CHAT_ROLE_CONFIG.general;
    const ai = new GoogleGenAI({ apiKey });
    const contents = cleanMessages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));
    const safeContextJson = sanitizeBriefContext(briefContext);
    const groundedInstruction = `${roleCfg.instruction}\n\nActive Cross-Border Launch Context (JSON):\n${safeContextJson}`;

    let usedModel = roleCfg.model;
    let response;
    try {
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config: {
          systemInstruction: groundedInstruction,
          ...(roleCfg.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: roleCfg.thinkingLevel } }
            : {}),
        },
      });
    } catch (primaryErr) {
      if (!shouldFallbackToLite(primaryErr) || usedModel === 'gemini-3.1-flash-lite') {
        throw primaryErr;
      }
      usedModel = 'gemini-3.1-flash-lite';
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config: { systemInstruction: groundedInstruction },
      });
    }

    const reply = response.text?.trim();
    if (!reply) {
      sendJson(res, 502, { error: 'The advisor model returned an empty reply.' });
      return;
    }

    sendJson(res, 200, {
      reply,
      model: usedModel,
      roleLabel: roleCfg.label,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to complete advisor request';
    sendJson(res, 500, { error: message });
  }
}
