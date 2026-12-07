import { useEffect, useRef, useState } from 'react';
import type { MultiPoint } from 'geojson';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { StatsStrip } from '~/components/StatsStrip';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from '~/utils/constants';
import { getRegionSites, REGIONS, WORLD_FEATURES } from '~/utils/geo';
import type { Region } from '~/utils/geo';
import { getNodeSites } from '~/utils/sites';
import { getSummaryStats } from '~/utils/summary';
import { RegionPanel } from './RegionPanel';

const LOCATOR_WIDTH = 220;
const LOCATOR_EXTENT: MultiPoint = {
  type: 'MultiPoint',
  coordinates: [
    [-170, -56],
    [180, 80],
  ],
};

// Where the panels are, with a clickable rectangle per region
function WorldLocator({ onPick }: { onPick: (region: Region) => void }) {
  const projection = geoEquirectangular().fitWidth(LOCATOR_WIDTH, LOCATOR_EXTENT);
  const top = projection([-170, 80])?.[1] ?? 0;
  const bottom = projection([180, -56])?.[1] ?? 0;
  const path = geoPath(projection);
  const height = Math.ceil(bottom - top);

  return (
    <svg
      viewBox={`0 ${top} ${LOCATOR_WIDTH} ${height}`}
      className="hidden h-auto w-[180px] shrink-0 md:block xl:w-[220px]"
      role="group"
      aria-label="World locator"
      data-cy="world-locator"
    >
      {WORLD_FEATURES.map((country) => (
        <path key={country.properties.name} d={path(country) ?? ''} fill="#E5E7EB" />
      ))}
      {REGIONS.map((region) => {
        const [west, south, east, north] = region.bbox;
        const [x1, y1] = projection([west, north]) ?? [0, 0];
        const [x2, y2] = projection([east, south]) ?? [0, 0];
        return (
          <g
            key={region.id}
            onClick={() => onPick(region)}
            className="cursor-pointer"
            role="button"
            aria-label={`Go to ${region.name}`}
            data-cy={`locator-${region.id}`}
          >
            <title>{region.name}</title>
            <rect
              x={x1}
              y={y1}
              width={x2 - x1}
              height={y2 - y1}
              rx={2}
              fill="#D9748D"
              fillOpacity={0.25}
              stroke="#D9748D"
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </svg>
  );
}

interface RegionPanelsProps {
  onSelectCommunity: (communityId: string) => void;
}

// EXPERIMENT: replaces the world map with one zoomed panel per region. On large screens the strip
// and the panels fill the screen under the header (6rem high).
export function RegionPanels({ onSelectCommunity }: RegionPanelsProps) {
  const [flashId, setFlashId] = useState<string | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const sites = getNodeSites();
  const summary = getSummaryStats(COMMUNITIES, NODES, COMMUNITY_STATS);
  const datasets = Object.values(COMMUNITY_STATS).reduce(
    (total, { datasets: count }) => total + (count ?? 0),
    0
  );
  const regionSites = REGIONS.map((region) => ({ region, sites: getRegionSites(region, sites) }));
  const continents = regionSites.filter((entry) => entry.sites.length > 0).length;
  // Reach counts the onboarding sites' countries too; the node countries alone would be fewer
  const countriesReached = new Set(sites.map((site) => site.country)).size;

  const handlePick = (region: Region) => {
    document
      .querySelector(`[data-cy="region-panel-${region.id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setFlashId(region.id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlashId(null), 1400);
  };

  const byId = Object.fromEntries(regionSites.map((entry) => [entry.region.id, entry]));
  const layout: Record<string, string> = {
    europe: 'md:col-span-2 xl:col-span-1 xl:col-start-1 xl:row-span-2',
    'north-america': 'xl:col-start-2',
    australia: 'xl:col-start-2',
  };

  return (
    <section className="flex flex-col gap-4 xl:h-[calc(100vh-6rem-2rem)] xl:min-h-[560px]">
      <StatsStrip
        communities={COMMUNITIES.length}
        continents={continents}
        stats={[
          { key: 'subjects', label: 'subjects', value: summary.subjects },
          { key: 'datasets', label: 'datasets', value: datasets },
          { key: 'nodes', label: 'federated nodes', value: summary.nodes },
          { key: 'countries', label: 'countries reached', value: countriesReached },
        ]}
        locator={<WorldLocator onPick={handlePick} />}
      />
      <div className="grid min-h-0 grid-cols-1 gap-4 md:grid-cols-2 xl:flex-1 xl:grid-cols-[1.25fr_1fr] xl:grid-rows-[1.6fr_1fr]">
        {REGIONS.map((region) => (
          <RegionPanel
            key={region.id}
            region={region}
            sites={byId[region.id].sites}
            flashing={flashId === region.id}
            onSelectCommunity={onSelectCommunity}
            className={layout[region.id]}
            mapClassName={region.id === 'europe' ? 'md:aspect-[16/9]' : undefined}
          />
        ))}
      </div>
    </section>
  );
}
