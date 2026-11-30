import { CountryDossier, LaunchBrief, SectorName } from './types';
import type { SyncOrigin } from './syncAndConnectivity';

export interface CachedDossiersRecord {
  key: 'all-dossiers';
  dossiers: CountryDossier[];
  cachedAt: string;
  lastServerSyncAt: string | null;
  syncOrigin: SyncOrigin;
}

export interface CachedLaunchBriefRecord {
  key: 'last-brief';
  homeId: string;
  targetId: string;
  sector: SectorName;
  brief: LaunchBrief;
  aiSummary: string | null;
  aiModel: string | null;
  cachedAt: string;
}

const DB_NAME = 'cbn-offline-cache';
const DB_VERSION = 1;
const STORE_DOSSIERS = 'dossiers';
const STORE_BRIEFS = 'briefs';

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DOSSIERS)) {
        db.createObjectStore(STORE_DOSSIERS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BRIEFS)) {
        db.createObjectStore(STORE_BRIEFS, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function cacheParsedDossiers(
  dossiers: CountryDossier[],
  meta?: {
    syncOrigin?: SyncOrigin;
    lastServerSyncAt?: string | null;
  },
): Promise<{ cachedAt: string; lastServerSyncAt: string | null; syncOrigin: SyncOrigin }> {
  const nowIso = new Date().toISOString();
  const syncOrigin: SyncOrigin = meta?.syncOrigin ?? 'cache';
  let resolvedLastServerSyncAt = meta?.lastServerSyncAt ?? null;

  if (!hasIndexedDB() || dossiers.length === 0) {
    return {
      cachedAt: nowIso,
      lastServerSyncAt: resolvedLastServerSyncAt,
      syncOrigin,
    };
  }

  try {
    if (resolvedLastServerSyncAt === null) {
      const existing = await readCachedDossiers();
      if (existing?.lastServerSyncAt) {
        resolvedLastServerSyncAt = existing.lastServerSyncAt;
      }
    }

    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOSSIERS, 'readwrite');
      const store = tx.objectStore(STORE_DOSSIERS);
      const record: CachedDossiersRecord = {
        key: 'all-dossiers',
        dossiers,
        cachedAt: nowIso,
        lastServerSyncAt: resolvedLastServerSyncAt,
        syncOrigin,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write cached dossiers'));
    });
    db.close();
  } catch {
    // Graceful no-op in restricted browser modes
  }

  return {
    cachedAt: nowIso,
    lastServerSyncAt: resolvedLastServerSyncAt,
    syncOrigin,
  };
}

export async function readCachedDossiers(): Promise<CachedDossiersRecord | null> {
  if (!hasIndexedDB()) return null;
  try {
    const db = await openOfflineDb();
    const record = await new Promise<CachedDossiersRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_DOSSIERS, 'readonly');
      const store = tx.objectStore(STORE_DOSSIERS);
      const req = store.get('all-dossiers');
      req.onsuccess = () => resolve((req.result as CachedDossiersRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to read cached dossiers'));
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function cacheLastLaunchBrief(payload: {
  homeId: string;
  targetId: string;
  sector: SectorName;
  brief: LaunchBrief;
  aiSummary: string | null;
  aiModel: string | null;
}): Promise<void> {
  if (!hasIndexedDB()) return;
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BRIEFS, 'readwrite');
      const store = tx.objectStore(STORE_BRIEFS);
      const record: CachedLaunchBriefRecord = {
        key: 'last-brief',
        homeId: payload.homeId,
        targetId: payload.targetId,
        sector: payload.sector,
        brief: payload.brief,
        aiSummary: payload.aiSummary,
        aiModel: payload.aiModel,
        cachedAt: new Date().toISOString(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to cache last brief'));
    });
    db.close();
  } catch {
    // Graceful no-op
  }
}

export async function readLastLaunchBrief(): Promise<CachedLaunchBriefRecord | null> {
  if (!hasIndexedDB()) return null;
  try {
    const db = await openOfflineDb();
    const record = await new Promise<CachedLaunchBriefRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_BRIEFS, 'readonly');
      const store = tx.objectStore(STORE_BRIEFS);
      const req = store.get('last-brief');
      req.onsuccess = () => resolve((req.result as CachedLaunchBriefRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to read cached brief'));
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}
