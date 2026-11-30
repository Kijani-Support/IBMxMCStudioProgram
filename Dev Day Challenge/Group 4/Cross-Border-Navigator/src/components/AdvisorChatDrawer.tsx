import { useEffect, useRef, useState } from 'react';
import { X, Send, Trash2, MessageSquare, Loader2, AlertCircle, Copy, Check, WifiOff } from 'lucide-react';
import {
  buildAdvisorContextPayload,
  ChatMessage,
  ChatRoleKey,
  getAdvisorStarterPrompts,
  ROLE_OPTIONS,
} from '../lib/advisorChatConfig';
import { LaunchBrief } from '../lib/types';
import { FormattedAdvisorText } from './FormattedAdvisorText';
import { BTN_ICON, BTN_PRIMARY_EMERALD } from './uiButton';

export type { ChatRoleKey };

interface AdvisorChatDrawerProps {
  isOpen: boolean;
  brief: LaunchBrief | null;
  isOnline: boolean;
  onClose: () => void;
}

export function AdvisorChatDrawer({ isOpen, brief, isOnline, onClose }: AdvisorChatDrawerProps) {
  const [selectedRole, setSelectedRole] = useState<ChatRoleKey>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && threadEndRef.current) {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, sending]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeRoleCfg = ROLE_OPTIONS.find((r) => r.key === selectedRole) || ROLE_OPTIONS[0];
  const starterPrompts = getAdvisorStarterPrompts(brief);

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId((curr) => (curr === msgId ? null : curr)), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    if (!isOnline) {
      setError('You are currently offline. Reconnect to ask the AI Advisor.');
      return;
    }

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          briefContext: buildAdvisorContextPayload(brief),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        model?: string;
        roleLabel?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply!,
          modelUsed: data.model || activeRoleCfg.model,
          roleLabel: data.roleLabel || activeRoleCfg.label,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach advisor');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="no-print fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-[1px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ask AI Advisor modal"
        className="no-print fixed z-50 bottom-[4.5rem] inset-x-3 sm:inset-x-auto sm:bottom-[4.75rem] sm:right-6 w-auto sm:w-[460px] md:w-[520px] max-h-[calc(100dvh-6rem)] sm:h-[min(74vh,620px)] bg-white border border-slate-200 rounded-2xl flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Ask AI Advisor — Regulatory &amp; Launch Chat
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {brief
                  ? `Grounded in ${brief.home.fileName} → ${brief.target.fileName} (${brief.sector})`
                  : 'Grounded in loaded country dossiers'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                aria-label="Clear conversation history"
                title="Clear conversation"
                className={BTN_ICON}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close advisor chat"
              className={BTN_ICON}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-medium">Advisor Role &amp; Model</span>
            <span className="font-mono text-[11px] text-slate-500 truncate">{activeRoleCfg.model}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ROLE_OPTIONS.map((opt) => {
              const active = opt.key === selectedRole;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedRole(opt.key)}
                  className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border-emerald-700 text-slate-900 shadow-xs'
                      : 'bg-white/60 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{opt.label}</p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">{opt.model}</p>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">{activeRoleCfg.description}</p>
        </div>

        {!isOnline && (
          <div
            role="status"
            className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-950"
          >
            <WifiOff className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
            <span>Offline mode active — AI Advisor queries require an internet connection.</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Ask multi-turn questions about regulators, documents needed, tax deltas, language shifts, or security/audit gaps for your active route.
              </p>
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Suggested questions</p>
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!isOnline}
                    onClick={() => sendMessage(prompt)}
                    className="w-full text-left p-3 text-xs text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[94%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white whitespace-pre-wrap'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 w-full'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : <FormattedAdvisorText text={msg.text} />}
                </div>
                {msg.role === 'model' && (
                  <div className="mt-1.5 w-full flex items-center justify-between gap-2 px-1">
                    <span className="text-[11px] font-mono text-slate-400">
                      {msg.roleLabel} · {msg.modelUsed}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg.id, msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {copiedMsgId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                          <span className="text-emerald-800">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" aria-hidden="true" />
              <span>Consulting {activeRoleCfg.model}...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 bg-white flex items-end gap-2"
        >
          <label htmlFor="advisor-chat-input" className="sr-only">
            Ask a regulatory or launch question
          </label>
          <textarea
            id="advisor-chat-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            disabled={!isOnline}
            placeholder={
              isOnline
                ? 'Ask about permits, documents, Verify-First flags, or tax setup...'
                : 'Reconnect to ask the AI Advisor...'
            }
            className="flex-1 p-2.5 border border-slate-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:bg-slate-50 disabled:text-slate-400"
          />
          <button
            type="submit"
            disabled={!isOnline || sending || !input.trim()}
            aria-label="Send message"
            className={BTN_PRIMARY_EMERALD}
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </>
  );
}
