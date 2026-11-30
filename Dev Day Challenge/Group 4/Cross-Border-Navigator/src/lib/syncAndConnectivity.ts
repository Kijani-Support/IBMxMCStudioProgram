export type SyncOrigin = 'server' | 'bundle' | 'cache';

export interface SyncStatusInput {
  lastServerSyncAt: string | null;
  lastCachedAt: string | null;
  syncOrigin: SyncOrigin | null;
  isOnline: boolean;
  isSyncing: boolean;
  syncError: string | null;
}

export interface SyncStatusSummary {
  state: 'syncing' | 'error' | 'offline' | 'synced' | 'fallback';
  headline: string;
  detail: string;
  formattedServerSyncTime: string;
  formattedCacheTime: string;
}

export interface UnavailableCapability {
  id: string;
  label: string;
  detail: string;
}

export interface ConnectivityGuardState {
  isOffline: boolean;
  headline: string;
  description: string;
  unavailableFeatures: UnavailableCapability[];
  availableFeatures: string[];
}

export function formatSyncTimestamp(isoString: string | null): string {
  if (!isoString) return 'Not yet synced';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown timestamp';

  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function describeSyncStatus(input: SyncStatusInput): SyncStatusSummary {
  const formattedServerSyncTime = formatSyncTimestamp(input.lastServerSyncAt);
  const formattedCacheTime = formatSyncTimestamp(input.lastCachedAt);

  if (input.isSyncing) {
    return {
      state: 'syncing',
      headline: 'Synchronizing IndexedDB with server...',
      detail: input.lastServerSyncAt
        ? `Previous server sync: ${formattedServerSyncTime}`
        : 'Checking /api/dossiers for latest dossier files',
      formattedServerSyncTime,
      formattedCacheTime,
    };
  }

  if (input.syncError) {
    return {
      state: 'error',
      headline: 'Sync check could not reach server',
      detail: `${input.syncError} · Last server sync: ${formattedServerSyncTime}`,
      formattedServerSyncTime,
      formattedCacheTime,
    };
  }

  if (!input.isOnline) {
    return {
      state: 'offline',
      headline: 'Offline — serving local IndexedDB state',
      detail: input.lastServerSyncAt
        ? `Last server sync: ${formattedServerSyncTime}`
        : `Cached locally: ${formattedCacheTime}`,
      formattedServerSyncTime,
      formattedCacheTime,
    };
  }

  if (input.syncOrigin === 'server' && input.lastServerSyncAt) {
    return {
      state: 'synced',
      headline: 'IndexedDB synchronized with server',
      detail: `Last server sync: ${formattedServerSyncTime}`,
      formattedServerSyncTime,
      formattedCacheTime,
    };
  }

  if (input.syncOrigin === 'bundle') {
    return {
      state: 'fallback',
      headline: 'Bundled dossier snapshot active',
      detail: input.lastServerSyncAt
        ? `Last server sync: ${formattedServerSyncTime} · Local cache updated ${formattedCacheTime}`
        : `Static bundle cached in IndexedDB: ${formattedCacheTime}`,
      formattedServerSyncTime,
      formattedCacheTime,
    };
  }

  return {
    state: 'fallback',
    headline: 'Local IndexedDB cache ready',
    detail: input.lastServerSyncAt
      ? `Last server sync: ${formattedServerSyncTime}`
      : `Cached locally: ${formattedCacheTime}`,
    formattedServerSyncTime,
    formattedCacheTime,
  };
}

export function getConnectivityGuardState(isOnline: boolean): ConnectivityGuardState {
  if (isOnline) {
    return {
      isOffline: false,
      headline: 'Connected',
      description: 'Live server sync and AI Advisor features are active.',
      unavailableFeatures: [],
      availableFeatures: [
        'AI Plain-Language Brief & Ask AI Advisor chat',
        'Live server dossier sync & disk uploads',
        'IndexedDB offline dossier cache & exports',
      ],
    };
  }

  return {
    isOffline: true,
    headline: 'Offline Connectivity Guard — Disconnected',
    description:
      'You are currently offline. Mission-critical cached dossiers remain accessible from IndexedDB, while network-dependent tools are paused until your connection returns.',
    unavailableFeatures: [
      {
        id: 'ai-generation',
        label: 'AI Generation Unavailable',
        detail:
          'Generate AI Plain-Language Brief and Ask AI Advisor chat cannot reach Gemini endpoints.',
      },
      {
        id: 'external-sync',
        label: 'External API Syncing Paused',
        detail:
          'Manual server dossier refresh, saving new files to disk, and remote playbook syncing are disabled.',
      },
    ],
    availableFeatures: [
      'Cached country dossiers & active Launch Brief (IndexedDB)',
      'Risk Matrix, Expansion Strategy Map & Compliance Calendar (.ics)',
      'Documents Needed checklist & Stakeholder Matrix (localStorage)',
      'High-fidelity PDF & Markdown brief exports',
    ],
  };
}
