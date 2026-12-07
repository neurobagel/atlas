import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import AccountBalanceRounded from '@mui/icons-material/AccountBalanceRounded';
import GroupsRounded from '@mui/icons-material/GroupsRounded';
import LayersRounded from '@mui/icons-material/LayersRounded';
import { ONBOARDING_COLOR } from '~/utils/constants';
import { COUNTRIES, MAP_HEIGHT, MAP_WIDTH, atlasName, countryPath, project } from '~/utils/geo';
import { getCalloutSites } from '~/utils/sites';
import type { Site, SiteKind } from '~/utils/sites';
import { CARD_H, CARD_W, PLACEMENTS } from './placements';
import type { Placement } from './placements';

const PINK = '#D9748D';
const PINK_DARK = '#A8556F';
const SLATE = '#3F3F46';
const LINE = '#71717A';

const KIND_STYLE: Record<SiteKind, { label: string; color: string; Icon: typeof LayersRounded }> = {
  platform: { label: 'Platform', color: '#5E8C3A', Icon: LayersRounded },
  consortium: { label: 'Consortium', color: '#4F7CAC', Icon: GroupsRounded },
  institute: { label: 'Institute', color: '#B35C44', Icon: AccountBalanceRounded },
};

function StatusDot({ status }: { status: Site['status'] }) {
  return status === 'active' ? (
    <span
      className="inline-block shrink-0 rounded-full bg-[#2E7D32]"
      style={{ width: '0.9em', height: '0.9em' }}
      title="Live"
    />
  ) : (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{
        width: '0.9em',
        height: '0.9em',
        border: `0.17em solid ${ONBOARDING_COLOR}`,
      }}
      title="Onboarding"
    />
  );
}

const REGIONS = ['North America', 'Europe', 'Australia'] as const;
function regionOf(site: Site) {
  if (site.country === 'USA' || site.country === 'Canada') return REGIONS[0];
  if (site.country === 'Australia') return REGIONS[2];
  return REGIONS[1];
}

function leaderPoints(placement: Placement, pin: [number, number]): [number, number][] {
  const { x, y, side, via } = placement;
  const [px, py] = pin;
  if (side === 'left' || side === 'right') {
    const start: [number, number] = [side === 'left' ? x : x + CARD_W, y + CARD_H / 2];
    return via === undefined
      ? [start, [px, start[1]], pin]
      : [start, [via, start[1]], [via, py], pin];
  }
  const start: [number, number] = [x + CARD_W / 2, side === 'top' ? y : y + CARD_H];
  return via === undefined
    ? [start, [start[0], py], pin]
    : [start, [start[0], via], [px, via], pin];
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

interface CalloutMapProps {
  selectedCommunityId: string | null;
  onSelectCommunity: (communityId: string) => void;
}

export function CalloutMap({ selectedCommunityId, onSelectCommunity }: CalloutMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const sites = useMemo(() => getCalloutSites(), []);
  const siteById = useMemo(() => new Map(sites.map((site) => [site.id, site])), [sites]);
  const litCountries = useMemo(
    () => new Set(sites.map((site) => atlasName(site.country))),
    [sites]
  );
  const pins = useMemo(() => new Map(sites.map((site) => [site.id, project(site)])), [sites]);

  const handleClick = (communityId: string) => {
    onSelectCommunity(communityId);
    document
      .querySelector(`[data-cy="community-card-${communityId}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div>
      <div
        className="relative w-full [container-type:inline-size]"
        style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="World map of Neurobagel sites"
        >
          <g>
            {COUNTRIES.map((country) => (
              <path
                key={String(country.id ?? country.properties?.name)}
                d={countryPath(country)}
                fill={litCountries.has(String(country.properties?.name)) ? PINK : '#D1D5DB'}
                stroke="#fff"
                strokeWidth={0.5}
              />
            ))}
          </g>
          {/* Leader lines */}
          <g fill="none" strokeLinejoin="round" className="max-md:hidden">
            {PLACEMENTS.map((placement) => {
              const pin = pins.get(placement.siteId);
              if (!pin) return null;
              const points = leaderPoints(placement, pin);
              const hot = hoveredId === placement.siteId;
              return (
                <g key={placement.siteId} opacity={hoveredId && !hot ? 0.35 : 1}>
                  <polyline
                    points={points.map((point) => point.join(',')).join(' ')}
                    stroke={hot ? PINK_DARK : LINE}
                    strokeWidth={hot ? 2 : 1}
                  />
                  <circle cx={points[0][0]} cy={points[0][1]} r={2} fill={hot ? PINK_DARK : LINE} />
                </g>
              );
            })}
          </g>
          {/* Pins; the pin of a hovered card is drawn last so it sits on top */}
          <g>
            {sites.map((site) => {
              const [cx, cy] = pins.get(site.id) ?? [0, 0];
              return (
                <circle
                  key={site.id}
                  cx={cx}
                  cy={cy}
                  r={3.4}
                  fill={PINK_DARK}
                  stroke="#fff"
                  strokeWidth={1.3}
                />
              );
            })}
            {hoveredId && pins.get(hoveredId) && (
              <circle
                cx={pins.get(hoveredId)![0]}
                cy={pins.get(hoveredId)![1]}
                r={5.5}
                fill={PINK}
                stroke="#fff"
                strokeWidth={1.8}
              />
            )}
          </g>
        </svg>

        {/* Cards: HTML over the SVG so the text stays crisp; every size is relative to the map */}
        <div className="absolute inset-0 hidden md:block">
          {PLACEMENTS.map((placement) => {
            const site = siteById.get(placement.siteId);
            if (!site) return null;
            const { color, Icon } = KIND_STYLE[site.kind];
            const dimmed = hoveredId !== null && hoveredId !== site.id;
            const hot = hoveredId === site.id;
            const selected = selectedCommunityId === site.communityId;
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => handleClick(site.communityId)}
                onMouseEnter={() => setHoveredId(site.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(site.id)}
                onBlur={() => setHoveredId(null)}
                aria-label={`${site.name}, ${site.city}, ${site.status === 'active' ? 'live' : 'onboarding'}`}
                className="absolute cursor-pointer overflow-hidden bg-white p-0 text-left shadow-sm transition-[opacity,transform,box-shadow] duration-150"
                data-cy={`callout-${site.id}`}
                style={{
                  left: pct(placement.x, MAP_WIDTH),
                  top: pct(placement.y, MAP_HEIGHT),
                  width: pct(CARD_W, MAP_WIDTH),
                  height: pct(CARD_H, MAP_HEIGHT),
                  fontSize: '0.92cqw',
                  borderRadius: '0.35em',
                  border: `1px ${site.status === 'active' ? 'solid' : 'dashed'} ${
                    selected || hot ? PINK : '#9CA3AF'
                  }`,
                  boxShadow: selected ? `0 0 0 0.15em ${PINK}` : undefined,
                  opacity: dimmed ? 0.5 : 1,
                  transform: hot ? 'translateY(-0.25em)' : undefined,
                  zIndex: hot ? 2 : 1,
                }}
              >
                <div
                  className="truncate px-[0.6em] font-bold leading-[1.7] text-white"
                  style={{ background: hot ? PINK_DARK : SLATE }}
                >
                  {site.name}
                </div>
                <div className="flex items-center gap-[0.45em] px-[0.6em] leading-[2.1]">
                  <Icon style={{ color, fontSize: '1.45em' }} />
                  <span className="min-w-0 flex-1 truncate text-zinc-700">{site.city}</span>
                  <StatusDot status={site.status} />
                </div>
              </button>
            );
          })}

          {/* Legend */}
          <Legend />
        </div>
      </div>

      {/* Below md the cards are hidden, so the sites are listed under the map instead */}
      <div className="px-4 pb-4 md:hidden" data-cy="site-list">
        {REGIONS.map((region) => (
          <div key={region} className="mt-3">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-500">
              {region}
            </div>
            {sites
              .filter((site) => regionOf(site) === region)
              .map((site) => {
                const { color, Icon } = KIND_STYLE[site.kind];
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => handleClick(site.communityId)}
                    className="flex w-full items-center gap-2 border-0 border-b border-solid border-zinc-200 bg-transparent py-1.5 text-left text-sm"
                  >
                    <Icon style={{ color, fontSize: 18 }} />
                    <span className="font-bold">{site.name}</span>
                    <span className="flex-1 text-zinc-600">{site.city}</span>
                    <span style={{ fontSize: 12 }}>
                      <StatusDot status={site.status} />
                    </span>
                  </button>
                );
              })}
          </div>
        ))}
        <LegendRows className="mt-4" />
      </div>
    </div>
  );
}

function Row({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-[0.4em]">
      {icon}
      <span>{label}</span>
    </div>
  );
}

function LegendRows({ className }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 ${className ?? ''}`}>
      {(Object.keys(KIND_STYLE) as SiteKind[]).map((kind) => {
        const { label, color, Icon } = KIND_STYLE[kind];
        return <Row key={kind} icon={<Icon style={{ color, fontSize: 16 }} />} label={label} />;
      })}
      <Row icon={<StatusDot status="active" />} label="Live" />
      <Row icon={<StatusDot status="onboarding" />} label="Onboarding" />
    </div>
  );
}

function Legend() {
  return (
    <div
      className="absolute rounded-md border border-solid border-zinc-300 bg-white/90 text-zinc-600"
      style={{
        right: pct(8, MAP_WIDTH),
        top: pct(6, MAP_HEIGHT),
        width: pct(106, MAP_WIDTH),
        fontSize: '0.8cqw',
        padding: '0.5em 0.7em',
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
        lineHeight: 1.25,
      }}
      data-cy="callout-legend"
    >
      <div className="mb-[0.3em] font-bold text-zinc-800">Kind</div>
      <div className="flex flex-col gap-[0.25em]">
        {(Object.keys(KIND_STYLE) as SiteKind[]).map((kind) => {
          const { label, color, Icon } = KIND_STYLE[kind];
          return (
            <Row key={kind} icon={<Icon style={{ color, fontSize: '1.5em' }} />} label={label} />
          );
        })}
      </div>
      <div className="mb-[0.3em] mt-[0.6em] font-bold text-zinc-800">Status</div>
      <div className="flex flex-col gap-[0.25em]">
        <Row icon={<StatusDot status="active" />} label="Live" />
        <Row icon={<StatusDot status="onboarding" />} label="Onboarding" />
      </div>
    </div>
  );
}
