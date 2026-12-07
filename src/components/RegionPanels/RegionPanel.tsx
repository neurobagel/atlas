import { useEffect, useMemo, useRef, useState } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { geoMercator, geoPath } from 'd3-geo';
import { ONBOARDING_COLOR } from '~/utils/constants';
import {
  getRegionFeatures,
  groupSitesByLocation,
  SITE_COUNTRIES,
  summarizeSites,
} from '~/utils/geo';
import type { Region, SiteGroup } from '~/utils/geo';
import type { Site } from '~/utils/sites';
import { DEFAULT_PLACEMENT, LABEL_PLACEMENTS } from './labelPlacements';

const SEA = '#F8FAFC';
const LAND = '#E5E7EB';
const PAD = 14;
// Below this panel width the labels would collide, so pins are numbered and listed under the map
const COMPACT_WIDTH = 440;
const NAME_LINE = 16;
const CITY_LINE = 14;

// "OBI (Ontario Brain Institute)" is labelled "OBI"
const shortName = (site: Site) => site.name.split(' (')[0];

function countLine({ sites, countries, live, onboarding }: ReturnType<typeof summarizeSites>) {
  const parts = [`${sites} sites`, `${countries} ${countries === 1 ? 'country' : 'countries'}`];
  const status = [live > 0 && `${live} live`, onboarding > 0 && `${onboarding} onboarding`].filter(
    Boolean
  );
  return [...parts, status.join(', ')].join(' · ');
}

// Numbered pins that land on top of each other (Montreal and Burlington on a phone) are pushed
// apart a little; the list under the map says which is which
function separate(points: [number, number][], minDistance: number) {
  const placed = points.map(([x, y]) => [x, y] as [number, number]);
  for (let pass = 0; pass < 8; pass += 1) {
    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        const dx = placed[j][0] - placed[i][0];
        const dy = placed[j][1] - placed[i][1];
        const distance = Math.hypot(dx, dy) || 0.01;
        if (distance < minDistance) {
          const push = (minDistance - distance) / 2;
          placed[i] = [
            placed[i][0] - (dx / distance) * push,
            placed[i][1] - (dy / distance) * push,
          ];
          placed[j] = [
            placed[j][0] + (dx / distance) * push,
            placed[j][1] + (dy / distance) * push,
          ];
        }
      }
    }
  }
  return placed;
}

interface RegionPanelProps {
  region: Region;
  sites: Site[];
  flashing: boolean;
  onSelectCommunity: (communityId: string) => void;
  className?: string;
  mapClassName?: string;
}

export function RegionPanel({
  region,
  sites,
  flashing,
  onSelectCommunity,
  className,
  mapClassName,
}: RegionPanelProps) {
  const theme = useTheme();
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // The map is drawn at its real pixel size so that labels keep a fixed text size
  useEffect(() => {
    const element = mapRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const compact = size.width > 0 && size.width < COMPACT_WIDTH;
  const features = useMemo(() => getRegionFeatures(region), [region]);
  const groups = useMemo(() => groupSitesByLocation(sites).sort((a, b) => b.lat - a.lat), [sites]);
  const summary = useMemo(() => summarizeSites(sites), [sites]);

  const { projection, paths } = useMemo(() => {
    const [west, south, east, north] = compact ? region.compactBbox : region.bbox;
    const proj = geoMercator().fitExtent(
      [
        [PAD, PAD],
        [Math.max(size.width - PAD, PAD + 1), Math.max(size.height - PAD, PAD + 1)],
      ],
      {
        type: 'MultiPoint',
        coordinates: [
          [west, south],
          [east, north],
        ],
      }
    );
    const path = geoPath(proj);
    return {
      projection: proj,
      paths: features.map((country) => ({ name: country.properties.name, d: path(country) ?? '' })),
    };
  }, [features, region, compact, size.width, size.height]);

  const positions = useMemo(() => {
    const projected = groups.map((group) => projection([group.lng, group.lat]) ?? [0, 0]);
    return compact ? separate(projected as [number, number][], 17) : projected;
  }, [groups, projection, compact]);

  const live = theme.palette.success.main;
  const primary = theme.palette.primary.main;

  const renderPin = (group: SiteGroup, index: number, x: number, y: number) => {
    const hasLive = group.sites.some((site) => site.status === 'active');
    const hasOnboarding = group.sites.some((site) => site.status === 'onboarding');
    const r = compact ? 8 : 5;
    return (
      <g key={group.key}>
        {hasLive && hasOnboarding ? (
          <>
            <path d={`M${x},${y - r} A${r},${r} 0 0 0 ${x},${y + r} Z`} fill={live} />
            <path d={`M${x},${y - r} A${r},${r} 0 0 1 ${x},${y + r} Z`} fill={ONBOARDING_COLOR} />
            <circle cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={1.5} />
          </>
        ) : (
          <circle
            cx={x}
            cy={y}
            r={r}
            fill={hasLive ? live : ONBOARDING_COLOR}
            stroke="#fff"
            strokeWidth={1.5}
          />
        )}
        {compact && (
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={700}
            fill={hasLive && !hasOnboarding ? '#fff' : '#1F2937'}
            style={{ paintOrder: 'stroke', stroke: hasLive && !hasOnboarding ? live : 'none' }}
          >
            {index + 1}
          </text>
        )}
      </g>
    );
  };

  const renderLabel = (group: SiteGroup, x: number, y: number) => {
    const placement = LABEL_PLACEMENTS.find((p) => p.groupKey === group.key) ?? {
      ...DEFAULT_PLACEMENT,
      groupKey: group.key,
    };
    const { dx, dy, anchor } = placement;
    const stacked = group.sites.length > 1;
    const mixed = new Set(group.sites.map((site) => site.status)).size > 1;
    const height = group.sites.length * NAME_LINE + CITY_LINE;
    const top = y + dy - height / 2;
    const lx = x + dx;
    const halo = {
      paintOrder: 'stroke',
      stroke: '#fff',
      strokeWidth: 3,
      strokeLinejoin: 'round',
    } as const;
    return (
      <g>
        {placement.leader && (
          <line
            x1={x}
            y1={y}
            x2={lx + (anchor === 'start' ? -3 : 3)}
            y2={y + dy}
            stroke="#64748B"
            strokeWidth={1}
          />
        )}
        {group.sites.map((site, i) => {
          const dot = stacked && mixed && (
            <tspan fill={site.status === 'active' ? live : '#CA8A04'}>●</tspan>
          );
          return (
            <text
              key={site.id}
              x={lx}
              y={top + NAME_LINE * i + 12}
              textAnchor={anchor}
              fontSize={13}
              fontWeight={600}
              fill={theme.palette.text.primary}
              style={{ ...halo, cursor: 'pointer' }}
              onClick={(event) => {
                event.stopPropagation();
                onSelectCommunity(site.communityId);
              }}
              data-cy={`region-label-${site.id}`}
            >
              {anchor === 'start' && dot}
              {anchor === 'start' && dot && ' '}
              {shortName(site)}
              {anchor === 'end' && dot && ' '}
              {anchor === 'end' && dot}
            </text>
          );
        })}
        <text
          x={lx}
          y={top + NAME_LINE * group.sites.length + 11}
          textAnchor={anchor}
          fontSize={11}
          fill={theme.palette.text.secondary}
          style={halo}
        >
          {group.city}
        </text>
      </g>
    );
  };

  return (
    <Paper
      variant="outlined"
      className={`flex min-h-0 flex-col overflow-hidden rounded-xl ${className ?? ''}`}
      sx={{
        borderColor: flashing ? 'primary.main' : 'grey.300',
        boxShadow: flashing ? (t) => `0 0 0 3px ${t.palette.primary.main}55` : 'none',
        transition: 'box-shadow 0.3s, border-color 0.3s',
      }}
      data-cy={`region-panel-${region.id}`}
    >
      <div className="px-4 pb-2 pt-3">
        <Typography variant="h6" component="h2" className="font-bold !leading-tight">
          {region.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" data-cy={`region-count-${region.id}`}>
          {countLine(summary)}
        </Typography>
      </div>
      <div
        ref={mapRef}
        className={`relative aspect-[4/3] min-h-0 xl:aspect-auto xl:flex-1 ${mapClassName ?? ''}`}
        style={{ background: SEA }}
      >
        {size.width > 0 && (
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0 block"
            style={{ fontFamily: theme.typography.fontFamily }}
            role="img"
            aria-label={`${region.name}: ${summary.sites} sites`}
          >
            <g>
              {paths.map(({ name, d }) => {
                const hasSite = SITE_COUNTRIES.has(name);
                return (
                  <path
                    key={name}
                    d={d}
                    fill={hasSite ? `${primary}26` : LAND}
                    stroke={hasSite ? `${primary}66` : '#fff'}
                    strokeWidth={hasSite ? 1 : 0.5}
                  />
                );
              })}
            </g>
            {groups.map((group, i) => {
              const point = positions[i];
              if (!point) return null;
              return (
                <g
                  key={group.key}
                  opacity={!compact && hoveredKey !== null && hoveredKey !== group.key ? 0.3 : 1}
                  onMouseEnter={() => setHoveredKey(group.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => onSelectCommunity(group.sites[0].communityId)}
                  style={{ cursor: 'pointer' }}
                >
                  {!compact && renderLabel(group, point[0], point[1])}
                  {renderPin(group, i, point[0], point[1])}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {compact && (
        <Typography
          component="ol"
          variant="body2"
          className="m-0 list-none space-y-1 border-t border-gray-200 p-3 pl-4 text-sm"
        >
          {groups.map((group, i) => (
            <li key={group.key} className="flex gap-2">
              <span className="w-4 shrink-0 text-right font-bold">{i + 1}</span>
              <span>
                <b>{group.sites.map(shortName).join(', ')}</b>
                <span className="text-gray-500"> · {group.city}</span>
              </span>
            </li>
          ))}
        </Typography>
      )}
    </Paper>
  );
}
