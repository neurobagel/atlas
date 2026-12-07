import { useMemo, useState } from 'react';
import { COMMUNITIES, ONBOARDING_COLOR } from '~/utils/constants';
import { MAP_HEIGHT, MAP_WIDTH, getDotGrid, projection } from '~/utils/geo';
import { getPinOffsets } from '~/utils/map';
import { getNodeSites, toAtlasCountryName } from '~/utils/sites';
import type { Site } from '~/utils/sites';

const LIVE_COLOR = '#22C55E';
const DOT_SPACING = 7;
// getPinOffsets works in pixels; here one unit is a viewBox unit
const FAN_RADIUS = 6;
const COMMUNITY_NAMES = Object.fromEntries(COMMUNITIES.map(({ id, name }) => [id, name]));

interface Placed {
  site: Site;
  x: number;
  y: number;
}

// Joins the sites of each community in a chain sorted by longitude, with curved arcs.
//
// NOTE: these arcs are a visual metaphor for "federation". They are NOT real network links
// between the sites.
function buildArcs(placed: Placed[]) {
  const byCommunity = new Map<string, Placed[]>();
  placed.forEach((p) => {
    byCommunity.set(p.site.communityId, [...(byCommunity.get(p.site.communityId) ?? []), p]);
  });
  const arcs: { id: string; d: string }[] = [];
  byCommunity.forEach((group, communityId) => {
    const sorted = [...group].sort((a, b) => a.site.lng - b.site.lng);
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      // Lift the control point "up" by 20% of the distance between the endpoints
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2 - distance * 0.2;
      arcs.push({
        id: `${communityId}-${i}`,
        d: `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`,
      });
    }
  });
  return arcs;
}

export function DotMap() {
  const [hovered, setHovered] = useState<Placed | null>(null);

  const { dots, placed, arcs } = useMemo(() => {
    const sites = getNodeSites();
    const offsets = getPinOffsets(sites, FAN_RADIUS);
    const sitePlaced: Placed[] = sites.map((site) => {
      const [px, py] = projection([site.lng, site.lat]) ?? [0, 0];
      const [dx, dy] = offsets[site.id];
      return { site, x: px + dx, y: py + dy };
    });
    return {
      dots: getDotGrid(DOT_SPACING, new Set(sites.map((s) => toAtlasCountryName(s.country)))),
      placed: sitePlaced,
      arcs: buildArcs(sitePlaced),
    };
  }, []);

  return (
    <div className="relative w-full" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label="World map of Neurobagel sites, drawn as a grid of dots"
        data-cy="dot-map"
      >
        <defs>
          <radialGradient id="glow-active">
            <stop offset="0%" stopColor={LIVE_COLOR} stopOpacity="0.55" />
            <stop offset="100%" stopColor={LIVE_COLOR} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="glow-onboarding">
            <stop offset="0%" stopColor={ONBOARDING_COLOR} stopOpacity="0.55" />
            <stop offset="100%" stopColor={ONBOARDING_COLOR} stopOpacity="0" />
          </radialGradient>
        </defs>

        <g>
          {dots.map(({ x, y, highlighted }) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={1.6}
              fill={highlighted ? '#D9748D' : '#334155'}
              fillOpacity={highlighted ? 0.75 : 1}
            />
          ))}
        </g>

        <g fill="none" stroke="#F5A89B" strokeOpacity={0.35} strokeWidth={1}>
          {arcs.map(({ id, d }, i) => (
            <path
              key={id}
              d={d}
              pathLength={1}
              className="dotmap-arc"
              style={{ animationDelay: `${i * 0.05}s` }}
            />
          ))}
        </g>

        <g>
          {placed.map((p) => {
            const color = p.site.status === 'active' ? LIVE_COLOR : ONBOARDING_COLOR;
            return (
              <g
                key={p.site.id}
                onMouseEnter={() => setHovered(p)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r={14} fill={`url(#glow-${p.site.status})`} />
                {p.site.status === 'onboarding' && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={4}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.2}
                    className="dotmap-pulse"
                  />
                )}
                <circle cx={p.x} cy={p.y} r={3.5} fill="#fff" stroke={color} strokeWidth={1.5} />
              </g>
            );
          })}
        </g>
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-white/10 bg-slate-900/95 px-3 py-2 text-xs text-slate-200 shadow-xl"
          style={{
            left: `${(hovered.x / MAP_WIDTH) * 100}%`,
            top: `calc(${(hovered.y / MAP_HEIGHT) * 100}% - 14px)`,
          }}
          data-cy="dot-map-tooltip"
        >
          <div className="text-sm font-semibold text-white">{hovered.site.name}</div>
          <div>
            {hovered.site.city}, {hovered.site.country}
          </div>
          <div className="text-slate-400">{COMMUNITY_NAMES[hovered.site.communityId]}</div>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: hovered.site.status === 'active' ? LIVE_COLOR : ONBOARDING_COLOR,
              }}
            />
            {hovered.site.status === 'active' ? 'Live node' : 'Joining now'}
          </div>
        </div>
      )}
    </div>
  );
}
