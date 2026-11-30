import { useEffect, useRef, useState } from 'react';
import { WifiOff, Wifi, Ban, CheckCircle2, X } from 'lucide-react';
import { formatSyncTimestamp, getConnectivityGuardState } from '../lib/syncAndConnectivity';

interface OfflineConnectivityGuardProps {
  lastServerSyncAt: string | null;
  lastCachedAt: string | null;
}

export function OfflineConnectivityGuard({
  lastServerSyncAt,
  lastCachedAt,
}: OfflineConnectivityGuardProps) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [dismissedOffline, setDismissedOffline] = useState(false);
  const [reconnectedNotice, setReconnectedNotice] = useState(false);
  const wasOfflineRef = useRef(!isOnline);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setDismissedOffline(false);
      if (wasOfflineRef.current) {
        setReconnectedNotice(true);
      }
      wasOfflineRef.current = false;
    };

    const handleOffline = () => {
      setIsOnline(false);
      setDismissedOffline(false);
      setReconnectedNotice(false);
      wasOfflineRef.current = true;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!reconnectedNotice) return;
    const timer = window.setTimeout(() => setReconnectedNotice(false), 6000);
    return () => window.clearTimeout(timer);
  }, [reconnectedNotice]);

  if (isOnline && !reconnectedNotice) {
    return null;
  }

  if (isOnline && reconnectedNotice) {
    return (
      <section
        role="status"
        aria-live="polite"
        aria-label="Offline Connectivity Guard — Connection Restored"
        className="no-print bg-emerald-50 border border-emerald-200 rounded-xl px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-xs text-emerald-950"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Wifi className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          <p className="font-medium">
            Connection restored — AI Advisor chat, AI brief generation, and server dossier sync are available again.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReconnectedNotice(false)}
          aria-label="Dismiss connection restored notice"
          className="p-1 text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100 rounded-md cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </section>
    );
  }

  if (dismissedOffline) {
    return null;
  }

  const guardState = getConnectivityGuardState(false);
  const syncTimestamp = lastServerSyncAt || lastCachedAt;

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Offline Connectivity Guard"
      className="no-print bg-amber-50 border border-amber-300 rounded-xl px-4 sm:px-5 py-4 space-y-3 text-slate-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <WifiOff className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-sm font-semibold text-amber-950">{guardState.headline}</h2>
              {syncTimestamp && (
                <span className="text-xs font-mono tabular-nums text-amber-900">
                  · {lastServerSyncAt ? 'Last server sync' : 'Local IndexedDB cache'}:{' '}
                  {formatSyncTimestamp(syncTimestamp)}
                </span>
              )}
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">{guardState.description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissedOffline(true)}
          aria-label="Dismiss offline connectivity banner"
          className="h-8 px-3 text-xs font-medium text-amber-900 hover:text-amber-950 hover:bg-amber-100 border border-amber-300/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          Dismiss
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-amber-200/80 text-xs">
        <div className="space-y-1.5">
          <p className="font-semibold text-amber-950">Unavailable while disconnected</p>
          <ul className="space-y-1 text-amber-900">
            {guardState.unavailableFeatures.map((item) => (
              <li key={item.id} className="flex items-start gap-2">
                <Ban className="w-3.5 h-3.5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-amber-950">{item.label}:</strong> {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <p className="font-semibold text-emerald-950">Available from IndexedDB &amp; local storage</p>
          <ul className="space-y-1 text-slate-700">
            {guardState.availableFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
