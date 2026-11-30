import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  CountryFeatureProps,
  MapMode,
  renderAfricaMapSvg,
  SVG_HEIGHT,
  SVG_WIDTH,
} from '../lib/africaMapD3';
import {
  AfricaMapNode,
  AFRICA_DOSSIER_ID_BY_ISO,
  CorridorStrategyData,
  EXTRA_AFRICA_CONTEXT_ISOS,
} from '../lib/strategyMap';
import { LaunchBrief, SourceRef } from '../lib/types';
import { BTN_COMPACT_EMERALD, BTN_COMPACT_OUTLINE } from './uiButton';

export type { MapMode };

interface AfricaGeoMapCardProps {
  brief: LaunchBrief;
  strategy: CorridorStrategyData;
  mapMode: MapMode;
  activeBlocFilter: string;
  inspectedCountryId: string;
  onSelectInspected: (id: string) => void;
  onSelectHome: (homeId: string) => void;
  onSelectTarget: (targetId: string) => void;
  onInspectSource: (source: SourceRef) => void;
}

export function AfricaGeoMapCard({
  brief,
  strategy,
  mapMode,
  activeBlocFilter,
  inspectedCountryId,
  onSelectInspected,
  onSelectHome,
  onSelectTarget,
  onInspectSource,
}: AfricaGeoMapCardProps) {
  const [africaGeo, setAfricaGeo] = useState<FeatureCollection<Geometry, CountryFeatureProps> | null>(
    null,
  );
  const [geoError, setGeoError] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<{
    node: AfricaMapNode;
    x: number;
    y: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('world-atlas/countries-50m.json')
      .then((mod) => {
        if (cancelled) return;
        const topo = (mod.default || mod) as unknown as Topology<{
          countries: GeometryCollection<CountryFeatureProps>;
        }>;
        const world = feature(topo, topo.objects.countries) as FeatureCollection<
          Geometry,
          CountryFeatureProps
        >;
        const africaFeatures = world.features.filter((f) => {
          const iso = f.id !== undefined ? String(f.id).padStart(3, '0') : '';
          const name = String(f.properties?.name || '');
          return (
            Boolean(AFRICA_DOSSIER_ID_BY_ISO[iso]) ||
            EXTRA_AFRICA_CONTEXT_ISOS.has(iso) ||
            name === 'Somaliland'
          );
        });
        setAfricaGeo({ type: 'FeatureCollection', features: africaFeatures });
      })
      .catch((err) => {
        if (cancelled) return;
        setGeoError(err instanceof Error ? err.message : 'Unable to load Africa map geometry');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || !africaGeo) return;
    zoomBehaviorRef.current = renderAfricaMapSvg({
      svgEl,
      africaGeo,
      brief,
      strategy,
      mapMode,
      activeBlocFilter,
      inspectedCountryId,
      onSelectInspected,
      onHoverNode: setHoveredNode,
    });
  }, [africaGeo, brief, strategy, mapMode, activeBlocFilter, inspectedCountryId, onSelectInspected]);

  const handleZoomStep = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(180).call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleZoomReset = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(200)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  const inspectedNode: AfricaMapNode | null =
    strategy.nodesById[inspectedCountryId] || strategy.nodesById[brief.target.id] || null;

  return (
    <section
      aria-label="Interactive African corridor map"
      className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/60">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-900" aria-hidden="true" />
            <span>Home</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700" aria-hidden="true" />
            <span>Target</span>
          </span>
          {mapMode === 'blocs' ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-300" aria-hidden="true" />
              <span>
                {activeBlocFilter === 'corridor'
                  ? 'Shared corridor bloc peers'
                  : `${activeBlocFilter} members`}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-10 h-2.5 rounded-xs bg-gradient-to-r from-amber-100 via-emerald-300 to-emerald-700"
                aria-hidden="true"
              />
              <span>Lower → Higher Ease Score</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleZoomStep(1.35)}
            aria-label="Zoom in map"
            title="Zoom in"
            className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(0.75)}
            aria-label="Zoom out map"
            title="Zoom out"
            className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomReset}
            aria-label="Reset map zoom"
            title="Reset map view"
            className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative bg-slate-50 overflow-hidden">
        {geoError ? (
          <div className="p-8 text-center text-xs text-red-700">{geoError}</div>
        ) : !africaGeo ? (
          <div className="h-[380px] sm:h-[520px] flex items-center justify-center text-xs text-slate-500">
            Loading African continent boundaries...
          </div>
        ) : (
          <svg
            ref={svgRef}
            data-testid="expansion-strategy-svg"
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`D3 map of Africa showing ${brief.home.countryName} to ${brief.target.countryName} corridor`}
          />
        )}

        {hoveredNode && (
          <div
            className="pointer-events-none absolute z-20 w-60 max-w-[calc(100%-1.5rem)] bg-slate-900 text-white rounded-lg px-3 py-2.5 shadow-lg text-xs space-y-1"
            style={{
              left: Math.min(Math.max(12, hoveredNode.x + 14), 240),
              top: Math.max(12, hoveredNode.y - 12),
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{hoveredNode.node.dossier.countryName}</span>
              <span className="font-mono text-emerald-300 tabular-nums">
                {hoveredNode.node.easeFromHome}/100 Ease
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Blocs: {hoveredNode.node.subBlocs.join(', ') || 'AU'}
            </p>
            <p className="text-[11px] text-slate-300 tabular-nums">
              CIT {hoveredNode.node.citRate !== null ? `${hoveredNode.node.citRate}%` : 'N/A'} · VAT{' '}
              {hoveredNode.node.vatRate !== null ? `${hoveredNode.node.vatRate}%` : 'N/A'} ·{' '}
              {hoveredNode.node.languageLabel}
            </p>
          </div>
        )}
      </div>

      {inspectedNode && (
        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <MapPin className="w-3.5 h-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
              <span className="font-semibold text-slate-900">
                {inspectedNode.dossier.countryName}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {inspectedNode.easeFromHome}/100 Ease Score
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-500 truncate">
                {inspectedNode.subBlocs.join(', ') || 'AU'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {inspectedNode.centralBank} · CIT{' '}
              {inspectedNode.citRate !== null ? `${inspectedNode.citRate}%` : 'N/A'} · VAT{' '}
              {inspectedNode.vatRate !== null ? `${inspectedNode.vatRate}%` : 'N/A'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onInspectSource(inspectedNode.dossier.overview.capital.source)}
              className={BTN_COMPACT_OUTLINE}
            >
              Inspect .md
            </button>
            {inspectedNode.dossier.id !== brief.home.id && (
              <button
                type="button"
                onClick={() => onSelectHome(inspectedNode.dossier.id)}
                className={BTN_COMPACT_OUTLINE}
              >
                Set as Home
              </button>
            )}
            {inspectedNode.dossier.id !== brief.target.id && (
              <button
                type="button"
                onClick={() => onSelectTarget(inspectedNode.dossier.id)}
                className={BTN_COMPACT_EMERALD}
              >
                Set as Target
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
