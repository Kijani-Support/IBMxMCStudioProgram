import * as d3 from 'd3';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { AfricaMapNode, CorridorStrategyData } from './strategyMap';
import { LaunchBrief } from './types';

export type MapMode = 'blocs' | 'ease';

export interface CountryFeatureProps {
  name?: string;
}

export type AfricaFeature = Feature<Geometry, CountryFeatureProps>;

export const SVG_WIDTH = 720;
export const SVG_HEIGHT = 640;

interface RenderAfricaMapOptions {
  svgEl: SVGSVGElement;
  africaGeo: FeatureCollection<Geometry, CountryFeatureProps>;
  brief: LaunchBrief;
  strategy: CorridorStrategyData;
  mapMode: MapMode;
  activeBlocFilter: string;
  inspectedCountryId: string;
  onSelectInspected: (id: string) => void;
  onHoverNode: (hover: { node: AfricaMapNode; x: number; y: number } | null) => void;
}

export function renderAfricaMapSvg({
  svgEl,
  africaGeo,
  brief,
  strategy,
  mapMode,
  activeBlocFilter,
  inspectedCountryId,
  onSelectInspected,
  onHoverNode,
}: RenderAfricaMapOptions): d3.ZoomBehavior<SVGSVGElement, unknown> {
  const svg = d3.select(svgEl);
  svg.selectAll('*').remove();

  const defs = svg.append('defs');
  const marker = defs
    .append('marker')
    .attr('id', 'corridor-arrow')
    .attr('viewBox', '0 -5 10 10')
    .attr('refX', 7)
    .attr('refY', 0)
    .attr('markerWidth', 6)
    .attr('markerHeight', 6)
    .attr('orient', 'auto');
  marker.append('path').attr('d', 'M0,-4L9,0L0,4Z').attr('fill', '#047857');

  svg.append('rect').attr('width', SVG_WIDTH).attr('height', SVG_HEIGHT).attr('fill', '#F8FAFC');
  const rootG = svg.append('g').attr('class', 'map-zoom-layer');

  const projection = d3
    .geoNaturalEarth1()
    .fitExtent(
      [
        [30, 28],
        [SVG_WIDTH - 30, SVG_HEIGHT - 28],
      ],
      africaGeo,
    );
  const pathGen = d3.geoPath(projection);

  rootG
    .append('path')
    .datum(d3.geoGraticule10())
    .attr('d', pathGen as unknown as string)
    .attr('fill', 'none')
    .attr('stroke', '#E2E8F0')
    .attr('stroke-width', 0.6)
    .attr('stroke-dasharray', '2,3');

  const easeColorScale = d3.scaleSequential(d3.interpolateYlGn).domain([20, 100]);

  const getCountryFill = (feat: AfricaFeature): string => {
    const iso = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    const node = strategy.nodesByIso[iso];
    if (!node) return '#EDF2F7';
    if (node.dossier.id === brief.home.id) return '#0F172A';
    if (node.dossier.id === brief.target.id) return '#047857';
    if (mapMode === 'ease') return easeColorScale(node.easeFromHome);

    if (activeBlocFilter === 'corridor') {
      if (node.sharedWithCorridor.length > 0) return '#6EE7B7';
      if (node.sharedWithHome.length > 0) return '#D1FAE5';
      return '#E2E8F0';
    }

    const matchesBloc = node.subBlocs.some(
      (b: string) => b.toUpperCase() === activeBlocFilter.toUpperCase(),
    );
    return matchesBloc ? '#34D399' : '#E2E8F0';
  };

  const getCountryStroke = (feat: AfricaFeature): { stroke: string; width: number } => {
    const iso = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    const node = strategy.nodesByIso[iso];
    if (!node) return { stroke: '#CBD5E1', width: 0.7 };
    if (node.dossier.id === brief.home.id || node.dossier.id === brief.target.id) {
      return { stroke: '#FFFFFF', width: 1.5 };
    }
    if (node.dossier.id === inspectedCountryId) {
      return { stroke: '#0F172A', width: 1.8 };
    }
    return { stroke: '#FFFFFF', width: 0.85 };
  };

  const countriesGroup = rootG.append('g').attr('class', 'countries-layer');
  countriesGroup
    .selectAll<SVGPathElement, AfricaFeature>('path.country-shape')
    .data(africaGeo.features)
    .enter()
    .append('path')
    .attr('class', 'country-shape')
    .attr('d', (d) => pathGen(d) || '')
    .attr('fill', (d) => getCountryFill(d))
    .attr('stroke', (d) => getCountryStroke(d).stroke)
    .attr('stroke-width', (d) => getCountryStroke(d).width)
    .style('cursor', (d) => {
      const iso = d.id !== undefined ? String(d.id).padStart(3, '0') : '';
      return strategy.nodesByIso[iso] ? 'pointer' : 'default';
    })
    .style('transition', 'fill 160ms ease, opacity 160ms ease')
    .on('mouseenter', function (event, d) {
      const iso = d.id !== undefined ? String(d.id).padStart(3, '0') : '';
      const node = strategy.nodesByIso[iso];
      if (!node) return;
      d3.select(this).attr('opacity', 0.86);
      const rect = svgEl.getBoundingClientRect();
      onHoverNode({ node, x: event.clientX - rect.left, y: event.clientY - rect.top });
    })
    .on('mousemove', function (event, d) {
      const iso = d.id !== undefined ? String(d.id).padStart(3, '0') : '';
      const node = strategy.nodesByIso[iso];
      if (!node) return;
      const rect = svgEl.getBoundingClientRect();
      onHoverNode({ node, x: event.clientX - rect.left, y: event.clientY - rect.top });
    })
    .on('mouseleave', function () {
      d3.select(this).attr('opacity', 1);
      onHoverNode(null);
    })
    .on('click', (_event, d) => {
      const iso = d.id !== undefined ? String(d.id).padStart(3, '0') : '';
      const node = strategy.nodesByIso[iso];
      if (node) onSelectInspected(node.dossier.id);
    });

  const getCentroidLonLat = (dossierId: string): [number, number] | null => {
    const node = strategy.nodesById[dossierId];
    if (!node?.isoNumeric) return null;
    const feat = africaGeo.features.find(
      (f) => f.id !== undefined && String(f.id).padStart(3, '0') === node.isoNumeric,
    );
    return feat ? d3.geoCentroid(feat) : null;
  };

  const islandIds = ['cabo-verde', 'comoros', 'mauritius', 'sao-tome-and-principe', 'seychelles'];
  const islandGroup = rootG.append('g').attr('class', 'island-markers');
  islandIds.forEach((id) => {
    const node = strategy.nodesById[id];
    const lonLat = getCentroidLonLat(id);
    if (!node || !lonLat) return;
    const pt = projection(lonLat);
    if (!pt) return;

    const isHome = id === brief.home.id;
    const isTarget = id === brief.target.id;
    const fill = isHome
      ? '#0F172A'
      : isTarget
        ? '#047857'
        : mapMode === 'ease'
          ? easeColorScale(node.easeFromHome)
          : activeBlocFilter === 'corridor'
            ? node.sharedWithCorridor.length > 0
              ? '#34D399'
              : '#94A3B8'
            : node.subBlocs.some((b: string) => b.toUpperCase() === activeBlocFilter.toUpperCase())
              ? '#34D399'
              : '#94A3B8';

    islandGroup
      .append('circle')
      .attr('cx', pt[0])
      .attr('cy', pt[1])
      .attr('r', isHome || isTarget ? 6.5 : 4.5)
      .attr('fill', fill)
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.3)
      .style('cursor', 'pointer')
      .on('mouseenter', (event) => {
        const rect = svgEl.getBoundingClientRect();
        onHoverNode({ node, x: event.clientX - rect.left, y: event.clientY - rect.top });
      })
      .on('mouseleave', () => onHoverNode(null))
      .on('click', () => onSelectInspected(node.dossier.id));
  });

  const homeLonLat = getCentroidLonLat(brief.home.id);
  const targetLonLat = getCentroidLonLat(brief.target.id);
  if (homeLonLat && targetLonLat && brief.home.id !== brief.target.id) {
    const homePt = projection(homeLonLat);
    const targetPt = projection(targetLonLat);
    if (homePt && targetPt) {
      const dx = targetPt[0] - homePt[0];
      const dy = targetPt[1] - homePt[1];
      const dist = Math.hypot(dx, dy);
      const midX = (homePt[0] + targetPt[0]) / 2;
      const midY = (homePt[1] + targetPt[1]) / 2;
      const arcOffset = Math.min(75, Math.max(24, dist * 0.25));
      const ctrlX = midX + (-dy / (dist || 1)) * arcOffset;
      const ctrlY = midY + (dx / (dist || 1)) * arcOffset;
      const arcPath = `M ${homePt[0]},${homePt[1]} Q ${ctrlX},${ctrlY} ${targetPt[0]},${targetPt[1]}`;

      rootG
        .append('path')
        .attr('d', arcPath)
        .attr('fill', 'none')
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 4.5)
        .attr('stroke-linecap', 'round')
        .attr('opacity', 0.85)
        .style('pointer-events', 'none');

      rootG
        .append('path')
        .attr('d', arcPath)
        .attr('fill', 'none')
        .attr('stroke', '#047857')
        .attr('stroke-width', 2.4)
        .attr('stroke-dasharray', '6,4')
        .attr('stroke-linecap', 'round')
        .attr('marker-end', 'url(#corridor-arrow)')
        .style('pointer-events', 'none');

      const drawPin = (pt: [number, number], label: string, bgColor: string) => {
        const g = rootG.append('g').style('pointer-events', 'none');
        g.append('circle')
          .attr('cx', pt[0])
          .attr('cy', pt[1])
          .attr('r', 5.5)
          .attr('fill', bgColor)
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', 2);

        const textW = Math.max(54, label.length * 6.5 + 14);
        const lx = pt[0] - textW / 2;
        const ly = pt[1] - 24;
        g.append('rect')
          .attr('x', lx)
          .attr('y', ly)
          .attr('width', textW)
          .attr('height', 16)
          .attr('rx', 4)
          .attr('fill', bgColor)
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', 1);

        g.append('text')
          .attr('x', pt[0])
          .attr('y', ly + 11)
          .attr('text-anchor', 'middle')
          .attr('fill', '#FFFFFF')
          .attr('font-size', '9.5px')
          .attr('font-weight', '600')
          .attr('font-family', 'ui-sans-serif, system-ui, sans-serif')
          .text(label);
      };

      drawPin(homePt, `Home: ${brief.home.countryName}`, '#0F172A');
      drawPin(targetPt, `Target: ${brief.target.countryName}`, '#047857');
    }
  }

  const zoomBehavior = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, 5])
    .filter((event) => event.type !== 'wheel')
    .on('zoom', (event) => {
      rootG.attr('transform', event.transform.toString());
    });

  svg.call(zoomBehavior);
  return zoomBehavior;
}
