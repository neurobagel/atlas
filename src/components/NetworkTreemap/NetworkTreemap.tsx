import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import { avatarColor, shade } from '~/utils/colors';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from '~/utils/constants';
import { getSummaryStats } from '~/utils/summary';
import {
  GROUPS,
  HEADER_HEIGHT,
  JOINING_ID,
  layoutTreemap,
  type GroupData,
  type LaidOutTile,
  type SizeMode,
} from '~/utils/treemap';
import { HeadlineRow, type HeadlineStats } from './HeadlineRow';

// EXPERIMENT: design 5, a finance-style treemap of the network (see docs/experiments/05-treemap.md)

const SLATE = '#1F2937';
const MD = 768;
const fmt = new Intl.NumberFormat('en-US');

const SUMMARY = getSummaryStats(COMMUNITIES, NODES, COMMUNITY_STATS);
const STATS: HeadlineStats = {
  sites: GROUPS.reduce((sum, g) => sum + g.tiles.length, 0),
  communities: SUMMARY.communities,
  subjects: SUMMARY.subjects,
  datasets: Object.values(COMMUNITY_STATS).reduce((sum, s) => sum + (s.datasets ?? 0), 0),
  nodes: SUMMARY.nodes,
  countriesReached: new Set([
    ...NODES.map((n) => n.country),
    ...COMMUNITIES.flatMap((c) =>
      c.status === 'onboarding' && c.onboardingSite ? [c.onboardingSite.country] : []
    ),
  ]).size,
};

// Slight, deterministic lightness variation per tile (about +-6%), so tiles read as separate pieces
const tileShade = (index: number) => (((index * 7) % 13) - 6) / 100;

function tileColors(tile: LaidOutTile, index: number) {
  if (tile.tile.status === 'onboarding') {
    return { background: '#FDEDAD', color: SLATE, border: '1.5px dashed #D97706' };
  }
  return {
    background: shade(avatarColor(tile.tile.communityId), tileShade(index)),
    color: '#fff',
    border: 'none',
  };
}

function groupTitle(group: GroupData) {
  if (group.communityId === null) return `${group.name} · ${group.tiles.length} communities`;
  return `${group.name} · ${fmt.format(group.subjects ?? 0)} subjects`;
}

interface NetworkTreemapProps {
  onSelectCommunity: (communityId: string) => void;
}

interface TooltipState {
  tile: LaidOutTile;
  x: number;
  y: number;
}

export function NetworkTreemap({ onSelectCommunity }: NetworkTreemapProps) {
  const [mode, setMode] = useState<SizeMode>('sites');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
  const [hoveredTile, setHoveredTile] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  // Preflight is off, so plain HTML does not pick up the app font by itself
  const { fontFamily } = useTheme().typography;

  // Fills the rest of the viewport on md+ (min 28rem); a 3:4 box on small screens
  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const width = box.clientWidth;
    const top = box.getBoundingClientRect().top + window.scrollY;
    const height =
      window.innerWidth < MD
        ? Math.round((width * 4) / 3)
        : Math.max(448, window.innerHeight - top - 16);
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (boxRef.current) observer.observe(boxRef.current);
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('load', measure);
    };
  }, [measure]);

  // The entrance animation runs once; after it, the tiles only transition between layouts
  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), 1400);
    return () => clearTimeout(timer);
  }, []);

  const layout = useMemo(
    () => layoutTreemap(GROUPS, mode, size.width, size.height),
    [mode, size.width, size.height]
  );

  const isSmall = size.width > 0 && size.width < MD - 32;

  const goToCard = (communityId: string | null) => {
    if (!communityId) return;
    onSelectCommunity(communityId);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .querySelector(`[data-cy="community-card-${communityId}"]`)
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };

  const showTooltip = (tile: LaidOutTile, event: React.MouseEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({ tile, x: event.clientX - rect.left, y: event.clientY - rect.top });
  };

  const onTileClick = (tile: LaidOutTile, event: React.MouseEvent) => {
    // On small screens the first tap shows the tooltip and the second one goes to the card
    if (isSmall && tooltip?.tile.tile.id !== tile.tile.id) {
      showTooltip(tile, event);
      return;
    }
    goToCard(tile.tile.communityId);
  };

  const tip = tooltip?.tile;
  const tipStats = tip ? COMMUNITY_STATS[tip.tile.communityId] : undefined;
  const tipCommunity = tip ? COMMUNITIES.find((c) => c.id === tip.tile.communityId) : undefined;
  const tipLeft = tooltip
    ? Math.min(Math.max(8, tooltip.x + 14), Math.max(8, size.width - 250))
    : 0;
  const tipTop = tooltip ? Math.min(tooltip.y + 16, Math.max(8, size.height - 140)) : 0;

  return (
    <section aria-label="Network treemap" data-cy="network-treemap" style={{ fontFamily }}>
      <HeadlineRow stats={STATS} mode={mode} onModeChange={setMode} />
      <div
        ref={boxRef}
        className="relative mt-3 w-full select-none overflow-hidden"
        style={{ height: size.height || undefined, minHeight: '28rem' }}
        onMouseLeave={() => {
          setTooltip(null);
          setHoveredGroup(null);
          setHoveredTile(null);
        }}
      >
        {size.width > 0 &&
          layout.groups.map((g) => {
            const hovered = hoveredGroup === g.group.id;
            return (
              <div key={g.group.id}>
                <button
                  type="button"
                  className="treemap-rect absolute flex items-center justify-between gap-2 overflow-hidden px-2 text-left text-[11px] font-semibold uppercase tracking-wide text-white"
                  style={{
                    left: g.x,
                    top: g.y,
                    width: g.w,
                    height: Math.min(HEADER_HEIGHT, g.h),
                    background: SLATE,
                    border: 0,
                    cursor: g.group.communityId ? 'pointer' : 'default',
                  }}
                  onMouseEnter={() => setHoveredGroup(g.group.id)}
                  onClick={() => goToCard(g.group.communityId ?? null)}
                  data-cy={`treemap-header-${g.group.id}`}
                  disabled={g.group.id === JOINING_ID}
                  aria-label={groupTitle(g.group)}
                >
                  {g.w > 70 && (
                    <span className="truncate">
                      {g.group.name}
                      <span className="font-normal normal-case opacity-80">
                        {groupTitle(g.group).slice(g.group.name.length)}
                      </span>
                    </span>
                  )}
                </button>
                <div
                  className="treemap-rect pointer-events-none absolute"
                  style={{
                    left: g.x,
                    top: g.y,
                    width: g.w,
                    height: g.h,
                    boxShadow: hovered ? `inset 0 0 0 2px ${SLATE}` : 'none',
                    zIndex: 5,
                  }}
                />
              </div>
            );
          })}
        {size.width > 0 &&
          layout.tiles.map((t, i) => {
            const colors = tileColors(t, i);
            const area = t.w * t.h;
            const showLabel = t.w >= 60 && t.h >= 28;
            const longestWord = Math.max(...t.tile.name.split(' ').map((word) => word.length));
            const nameSize = Math.max(
              11,
              Math.min(26, Math.sqrt(area) / 8, (t.w - 20) / (longestWord * 0.72))
            );
            const showCity = t.h >= nameSize * 3.2 && t.w >= 70;
            const hovered = hoveredTile === t.tile.id;
            return (
              <button
                type="button"
                key={t.tile.id}
                className={`treemap-rect absolute box-border overflow-hidden p-2 text-left ${
                  entered ? '' : 'treemap-enter'
                }`}
                style={{
                  left: t.x,
                  top: t.y,
                  width: t.w,
                  height: t.h,
                  background: colors.background,
                  color: colors.color,
                  border: colors.border,
                  filter: hovered ? 'brightness(1.12)' : undefined,
                  animationDelay: `${i * 25}ms`,
                  zIndex: hovered ? 6 : 1,
                }}
                onMouseEnter={(e) => {
                  setHoveredTile(t.tile.id);
                  setHoveredGroup(t.group.id);
                  showTooltip(t, e);
                }}
                onMouseMove={(e) => !isSmall && showTooltip(t, e)}
                onClick={(e) => onTileClick(t, e)}
                aria-label={`${t.tile.name}, ${t.tile.city}, ${t.tile.country}`}
                data-cy={`treemap-tile-${t.tile.id}`}
              >
                {showLabel && (
                  <>
                    <div
                      className="line-clamp-4 break-words font-bold leading-tight"
                      style={{ fontSize: nameSize }}
                    >
                      {t.tile.name}
                    </div>
                    {showCity && (
                      <div
                        className="mt-0.5 truncate opacity-75"
                        style={{ fontSize: Math.max(11, nameSize * 0.55) }}
                      >
                        {t.tile.city}
                      </div>
                    )}
                  </>
                )}
              </button>
            );
          })}
        {tooltip && tip && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 w-60 rounded-md bg-slate-900 p-3 text-xs text-white shadow-lg"
            style={{ left: tipLeft, top: tipTop }}
            data-cy="treemap-tooltip"
          >
            <div className="text-sm font-bold">{tip.tile.name}</div>
            <div className="opacity-80">
              {tip.tile.city}, {tip.tile.country}
            </div>
            <div className="mt-2">
              {tip.tile.status === 'active' ? (
                <>
                  Node of <b>{tipCommunity?.name}</b>
                </>
              ) : (
                <>
                  <b>{tipCommunity?.name}</b> is onboarding (not a live node yet)
                </>
              )}
            </div>
            {tipStats?.subjects !== undefined && (
              <div className="mt-1 opacity-80">
                Community: {fmt.format(tipStats.subjects)} subjects ·{' '}
                {fmt.format(tipStats.datasets ?? 0)} datasets
              </div>
            )}
            {isSmall && <div className="mt-1 opacity-60">Tap again to open the card</div>}
          </div>
        )}
      </div>
    </section>
  );
}
