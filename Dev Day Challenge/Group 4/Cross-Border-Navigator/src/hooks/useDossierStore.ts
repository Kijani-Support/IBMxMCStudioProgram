import { Dispatch, SetStateAction, useCallback, useEffect, useState } from 'react';
import { RawDossierPayload } from '../lib/briefHelpers';
import { getBundledDossiers } from '../lib/bundledDossiers';
import { parseDossierMarkdown } from '../lib/dossierParser';
import {
  cacheParsedDossiers,
  readCachedDossiers,
  readLastLaunchBrief,
} from '../lib/offlineCache';
import { SyncOrigin } from '../lib/syncAndConnectivity';
import { CountryDossier, SectorName } from '../lib/types';

interface UseDossierStoreOptions {
  setHomeId: Dispatch<SetStateAction<string>>;
  setTargetId: Dispatch<SetStateAction<string>>;
  setSector: Dispatch<SetStateAction<SectorName>>;
  setAiSummary: Dispatch<SetStateAction<string | null>>;
  setAiModel: Dispatch<SetStateAction<string | null>>;
}

export function useDossierStore({
  setHomeId,
  setTargetId,
  setSector,
  setAiSummary,
  setAiModel,
}: UseDossierStoreOptions) {
  const [dossiers, setDossiers] = useState<CountryDossier[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [usingOfflineCache, setUsingOfflineCache] = useState(false);
  const [offlineCachedAt, setOfflineCachedAt] = useState<string | null>(null);
  const [lastServerSyncAt, setLastServerSyncAt] = useState<string | null>(null);
  const [syncOrigin, setSyncOrigin] = useState<SyncOrigin | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchDiskDossiers = useCallback(
    async (isManualRefresh = false) => {
      try {
        setSyncError(null);

        if (isManualRefresh && typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncError('Device is offline — server sync requires internet connectivity.');
          return;
        }

        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setLoadError(null);

        // Optimistically hydrate from IndexedDB if nothing is in memory yet
        if (!isManualRefresh) {
          const [cachedDossiers, cachedBrief] = await Promise.all([
            readCachedDossiers(),
            readLastLaunchBrief(),
          ]);
          if (cachedDossiers && cachedDossiers.dossiers.length > 0) {
            setDossiers(cachedDossiers.dossiers);
            setOfflineCachedAt(cachedDossiers.cachedAt);
            setLastServerSyncAt(cachedDossiers.lastServerSyncAt ?? null);
            setSyncOrigin(cachedDossiers.syncOrigin ?? 'cache');
            setLoading(false);
          }
          if (cachedBrief && typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (!urlParams.has('home') && !urlParams.has('target') && !urlParams.has('sector')) {
              setHomeId(cachedBrief.homeId);
              setTargetId(cachedBrief.targetId);
              setSector(cachedBrief.sector);
            }
            if (cachedBrief.aiSummary) {
              setAiSummary(cachedBrief.aiSummary);
              setAiModel(cachedBrief.aiModel);
            }
          }
        }

        let parsed: CountryDossier[] = [];
        let loadedFromServer = false;
        let resolvedOrigin: SyncOrigin = 'cache';
        let serverSyncIso: string | null = null;
        let networkFetchFailed = false;

        try {
          const res = await fetch('/api/dossiers');
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const data = (await res.json()) as { dossiers?: RawDossierPayload[] };
            if (Array.isArray(data.dossiers) && data.dossiers.length > 0) {
              parsed = data.dossiers
                .map((item) => parseDossierMarkdown(item.rawMarkdown, item.fileName))
                .sort((a, b) => a.countryName.localeCompare(b.countryName));
              loadedFromServer = true;
              resolvedOrigin = 'server';
              serverSyncIso = new Date().toISOString();
            }
          }
        } catch {
          networkFetchFailed = true;
        }

        if (!loadedFromServer) {
          const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
          const cached = await readCachedDossiers();
          if (isOffline && cached && cached.dossiers.length > 0) {
            setDossiers((prev) => (prev.length > 0 ? prev : cached.dossiers));
            setUsingOfflineCache(true);
            setOfflineCachedAt(cached.cachedAt);
            setLastServerSyncAt(cached.lastServerSyncAt ?? null);
            setSyncOrigin(cached.syncOrigin ?? 'cache');
            setLoadError(null);
            if (isManualRefresh) {
              setSyncError('Device is offline — local IndexedDB cache preserved.');
            }
            return;
          }

          const bundled = getBundledDossiers();
          if (bundled.length > 0) {
            parsed = bundled
              .map((item) => parseDossierMarkdown(item.rawMarkdown, item.fileName))
              .sort((a, b) => a.countryName.localeCompare(b.countryName));
            resolvedOrigin = 'bundle';
            setUsingOfflineCache(isOffline);
            setOfflineCachedAt(new Date().toISOString());
            setSyncOrigin('bundle');
            if (cached?.lastServerSyncAt) {
              setLastServerSyncAt(cached.lastServerSyncAt);
            }
            if (isManualRefresh && networkFetchFailed) {
              setSyncError('Unable to reach server /api/dossiers — bundled snapshot retained.');
            }
          } else if (cached && cached.dossiers.length > 0) {
            setDossiers((prev) => (prev.length > 0 ? prev : cached.dossiers));
            setUsingOfflineCache(true);
            setOfflineCachedAt(cached.cachedAt);
            setLastServerSyncAt(cached.lastServerSyncAt ?? null);
            setSyncOrigin(cached.syncOrigin ?? 'cache');
            setLoadError(null);
            if (isManualRefresh) {
              setSyncError('Unable to reach server — serving local IndexedDB cache.');
            }
            return;
          } else {
            throw new Error('Unable to load dossier files from /api/dossiers, cache, or bundle.');
          }
        } else {
          setUsingOfflineCache(false);
          setOfflineCachedAt(serverSyncIso);
          setLastServerSyncAt(serverSyncIso);
          setSyncOrigin('server');
        }

        setDossiers((prev) => {
          const diskIds = new Set(parsed.map((p) => p.id));
          const customOnly = prev.filter((p) => !diskIds.has(p.id));
          const merged = [...parsed, ...customOnly].sort((a, b) =>
            a.countryName.localeCompare(b.countryName),
          );
          void cacheParsedDossiers(merged, {
            syncOrigin: resolvedOrigin,
            lastServerSyncAt: serverSyncIso,
          }).then((savedMeta) => {
            setOfflineCachedAt(savedMeta.cachedAt);
            if (savedMeta.lastServerSyncAt) {
              setLastServerSyncAt(savedMeta.lastServerSyncAt);
            }
          });
          return merged;
        });

        if (parsed.length > 0) {
          setHomeId((current) =>
            parsed.some((d) => d.id === current) ? current : parsed[0].id,
          );
          setTargetId((current) =>
            parsed.some((d) => d.id === current)
              ? current
              : (parsed[1]?.id ?? parsed[0].id),
          );
        }
      } catch (err) {
        const cached = await readCachedDossiers();
        if (cached && cached.dossiers.length > 0) {
          setDossiers((prev) => (prev.length > 0 ? prev : cached.dossiers));
          setUsingOfflineCache(true);
          setOfflineCachedAt(cached.cachedAt);
          setLoadError(null);
        } else {
          setLoadError(err instanceof Error ? err.message : 'Unable to load country dossiers');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [setAiModel, setAiSummary, setHomeId, setSector, setTargetId],
  );

  useEffect(() => {
    fetchDiskDossiers(false);
  }, [fetchDiskDossiers]);

  const handleImportFiles = useCallback(
    async (items: RawDossierPayload[], saveToDisk: boolean) => {
      if (saveToDisk) {
        try {
          const res = await fetch('/api/dossiers/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ files: items }),
          });
          if (res.ok) {
            await fetchDiskDossiers(true);
          } else if (res.status !== 404 && res.status !== 405) {
            const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(errPayload.error || `Failed to save dossier to disk (${res.status})`);
          }
        } catch (err) {
          if (err instanceof Error && err.message.startsWith('Failed to save dossier')) {
            throw err;
          }
        }
      }

      const newlyParsed = items.map((item) =>
        parseDossierMarkdown(item.rawMarkdown, item.fileName),
      );
      setDossiers((prev) => {
        const map = new Map(prev.map((d) => [d.id, d]));
        for (const item of newlyParsed) {
          map.set(item.id, item);
        }
        const next = Array.from(map.values()).sort((a, b) =>
          a.countryName.localeCompare(b.countryName),
        );
        void cacheParsedDossiers(next);
        return next;
      });
      if (newlyParsed.length === 1) {
        setTargetId(newlyParsed[0].id);
      } else if (newlyParsed.length >= 2) {
        setHomeId(newlyParsed[0].id);
        setTargetId(newlyParsed[1].id);
      }
    },
    [fetchDiskDossiers, setHomeId, setTargetId],
  );

  return {
    dossiers,
    loading,
    refreshing,
    loadError,
    usingOfflineCache,
    offlineCachedAt,
    lastServerSyncAt,
    syncOrigin,
    syncError,
    fetchDiskDossiers,
    handleImportFiles,
  };
}
