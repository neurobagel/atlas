import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { forceCollide, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import type { Simulation, SimulationNodeDatum } from 'd3-force';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { CELLS, cellRadius, getArenaStats } from '~/utils/cells';
import type { Cell } from '~/utils/cells';
import { darken } from '~/utils/colors';
import { ONBOARDING_COLOR } from '~/utils/constants';
import { prefersReducedMotion } from '~/utils/motion';
import { StatsPanel } from './StatsPanel';

// EXPERIMENT: community cells. Area = subjects, node dots inside, onboarding cells at the rim.

const STATS = getArenaStats();
const BIGGEST_SUBJECTS = Math.max(...CELLS.map((cell) => cell.subjects ?? 0));
const MD_BREAKPOINT = 768;
const ARENA_PADDING = 12;
const PANEL_MARGIN = 20;

interface SimCell extends SimulationNodeDatum {
  id: string;
  cell: Cell;
  r: number;
  // Collision radius: the radius plus breathing room (and the label, for onboarding cells)
  cr: number;
  tx: number;
  ty: number;
  strength: number;
  phase: number;
  x: number;
  y: number;
}

interface Layout {
  width: number;
  height: number;
  isMobile: boolean;
  // The stats panel's rectangle inside the arena (desktop only)
  panel: { x0: number; y0: number; x1: number; y1: number } | null;
}

interface Hover {
  communityId: string;
  nodeId?: string;
  x: number;
  y: number;
}

// Small deterministic pseudo-random numbers, so the layout is the same on every load
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sizes({ width, height, isMobile }: Layout) {
  if (isMobile) {
    const m = Math.min(width, height);
    return { biggest: 0.2 * m, minR: 0.1 * m, onboarding: 0.06 * m };
  }
  return { biggest: 0.17 * height, minR: 48, onboarding: 32 };
}

function buildNodes(): SimCell[] {
  const random = seeded(7);
  return CELLS.map((cell) => ({
    id: cell.id,
    cell,
    r: 0,
    cr: 0,
    tx: 0,
    ty: 0,
    strength: 0,
    phase: random() * Math.PI * 2,
    x: 0,
    y: 0,
  }));
}

// Where the cells sit and what they are pulled towards for a given arena size
function applyLayout(nodes: SimCell[], layout: Layout) {
  const { width, height, isMobile, panel } = layout;
  const { biggest, minR, onboarding } = sizes(layout);
  const k = biggest / Math.sqrt(BIGGEST_SUBJECTS);
  // Shift the cluster right of the panel on wide screens
  const cx = panel ? width * 0.58 : width / 2;
  const cy = panel ? height * 0.54 : height / 2;
  const onboardingCells = nodes.filter((node) => node.cell.status === 'onboarding');
  // The onboarding cells wait on an ellipse around the cluster. On desktop they skip the panel's
  // top-left quarter.
  const first = panel ? -85 : -90;
  const span = panel ? 255 : 360 - 360 / onboardingCells.length;
  onboardingCells.forEach((node, index) => {
    const angle =
      ((first + (span * index) / Math.max(1, onboardingCells.length - 1)) * Math.PI) / 180;
    node.tx = cx + Math.cos(angle) * width * (panel ? 0.33 : 0.4);
    node.ty = cy + Math.sin(angle) * height * (panel ? 0.4 : 0.4);
  });
  nodes.forEach((node) => {
    const { cell } = node;
    if (cell.status === 'active') {
      node.r = cellRadius(cell.subjects ?? 0, k, minR);
      node.cr = node.r + (isMobile ? 6 : 12);
      node.tx = cx;
      node.ty = cy;
      node.strength = cell.subjects === BIGGEST_SUBJECTS ? 0.14 : 0.05;
    } else {
      node.r = onboarding;
      // Leaves room under the cell for its name
      node.cr = onboarding + (isMobile ? 6 : 16);
      node.strength = 0.02;
    }
  });
}

// Keeps cells inside the arena and out from under the stats panel
function constrain(nodes: SimCell[], { width, height, panel, isMobile }: Layout) {
  nodes.forEach((node) => {
    const labelRoom = node.cell.status === 'onboarding' && !isMobile ? 18 : 0;
    node.x = Math.min(width - node.r - ARENA_PADDING, Math.max(node.r + ARENA_PADDING, node.x));
    node.y = Math.min(
      height - node.r - ARENA_PADDING - labelRoom - (isMobile ? 40 : 0),
      Math.max(node.r + ARENA_PADDING, node.y)
    );
    // The stats panel and, at the bottom left, the key are kept clear
    const keepOut = panel ? [panel, { x0: 0, y0: height - 52, x1: 460, y1: height }] : [];
    keepOut.forEach((rect) => {
      const x0 = rect.x0 - node.r - PANEL_MARGIN;
      const x1 = rect.x1 + node.r + PANEL_MARGIN;
      const y0 = rect.y0 - node.r - PANEL_MARGIN;
      const y1 = rect.y1 + node.r + PANEL_MARGIN;
      if (node.x > x0 && node.x < x1 && node.y > y0 && node.y < y1) {
        // Push out through the nearest edge
        const exits = [
          { d: node.x - x0, apply: () => (node.x = x0) },
          { d: x1 - node.x, apply: () => (node.x = x1) },
          { d: node.y - y0, apply: () => (node.y = y0) },
          { d: y1 - node.y, apply: () => (node.y = y1) },
        ];
        exits.sort((p, q) => p.d - q.d)[0].apply();
      }
    });
  });
}

function createSimulation(nodes: SimCell[]): Simulation<SimCell, undefined> {
  return forceSimulation(nodes)
    .alphaTarget(0.005)
    .alphaDecay(0.012)
    .velocityDecay(0.3)
    .force(
      'collide',
      forceCollide<SimCell>((node) => node.cr)
        .strength(0.9)
        .iterations(2)
    )
    .force(
      'charge',
      forceManyBody<SimCell>().strength((node) => -node.r * 0.12)
    )
    .force(
      'x',
      forceX<SimCell>((node) => node.tx).strength((node) => node.strength)
    )
    .force(
      'y',
      forceY<SimCell>((node) => node.ty).strength((node) => node.strength)
    )
    .stop();
}

// Dots sit on a ring inside the cell, clear of the label. In small cells the label is lower and
// the dots fill the upper arc.
function dotPositions(count: number, r: number) {
  if (r > 80) {
    const ring = r * 0.86;
    return Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      return { x: Math.cos(angle) * ring, y: Math.sin(angle) * ring };
    });
  }
  const ring = r * 0.76;
  const from = (-160 * Math.PI) / 180;
  const to = (-20 * Math.PI) / 180;
  return Array.from({ length: count }, (_, i) => {
    const angle = count === 1 ? -Math.PI / 2 : from + ((to - from) * i) / (count - 1);
    return { x: Math.cos(angle) * ring, y: Math.sin(angle) * ring };
  });
}

interface CellArenaProps {
  selectedCommunityId: string | null;
  onSelect: (communityId: string) => void;
}

export function CellArena({ selectedCommunityId, onSelect }: CellArenaProps) {
  const theme = useTheme();
  const arenaRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const groupRefs = useRef(new Map<string, SVGGElement>());
  const nodes = useMemo(buildNodes, []);
  const simRef = useRef<Simulation<SimCell, undefined> | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const reduced = useMemo(prefersReducedMotion, []);

  // Positions are written straight to the DOM, so the animation doesn't re-render React
  const paint = (time: number, still: boolean) => {
    nodes.forEach((node) => {
      const group = groupRefs.current.get(node.id);
      if (!group) return;
      const wobble = still ? 0 : 1;
      const x = node.x + Math.sin(time / 2300 + node.phase) * 3 * wobble;
      const y = node.y + Math.cos(time / 2900 + node.phase * 1.3) * 3 * wobble;
      const scale = 1 + Math.sin(time / 1900 + node.phase) * 0.015 * wobble;
      group.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
    });
  };

  // Measure the arena and the panel, and refit the layout whenever the size changes
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return undefined;
    const measure = () => {
      const { width, height } = arena.getBoundingClientRect();
      if (!width || !height) return;
      const isMobile = width < MD_BREAKPOINT;
      const arenaBox = arena.getBoundingClientRect();
      const panelBox = panelRef.current?.getBoundingClientRect();
      const panel =
        !isMobile && panelBox
          ? {
              x0: panelBox.left - arenaBox.left,
              y0: panelBox.top - arenaBox.top,
              x1: panelBox.right - arenaBox.left,
              y1: panelBox.bottom - arenaBox.top,
            }
          : null;
      const previous = layoutRef.current;
      const next: Layout = { width, height, isMobile, panel };
      layoutRef.current = next;
      applyLayout(nodes, next);
      const animated = !reduced && !isMobile;
      if (!simRef.current) {
        // First layout: the onboarding cells start outside the arena edges, the rest bunched up
        const random = seeded(11);
        nodes.forEach((node) => {
          if (node.cell.status === 'onboarding' && animated) {
            const angle = Math.atan2(node.ty - height / 2, node.tx - width / 2);
            node.x = width / 2 + Math.cos(angle) * width * 0.6;
            node.y = height / 2 + Math.sin(angle) * height * 0.6;
          } else {
            node.x = node.tx + (random() - 0.5) * 80;
            node.y = node.ty + (random() - 0.5) * 80;
          }
        });
        simRef.current = createSimulation(nodes);
      } else if (previous) {
        nodes.forEach((node) => {
          node.x *= width / previous.width;
          node.y *= height / previous.height;
        });
      }
      const sim = simRef.current;
      sim.nodes(nodes);
      sim.force(
        'collide',
        forceCollide<SimCell>((node) => node.cr)
          .strength(0.9)
          .iterations(2)
      );
      if (animated) {
        sim.alpha(1);
      } else {
        // Static layout: settle it up front and draw it once
        sim.alpha(1).tick(300);
        constrain(nodes, next);
        paint(0, true);
      }
      setLayout(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(arena);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, reduced]);

  // The animation loop: physics, then a slow wobble on top. Paused while off screen.
  useEffect(() => {
    if (reduced || !layout || layout.isMobile) return undefined;
    let frame = 0;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (arenaRef.current) observer.observe(arenaRef.current);
    const step = (time: number) => {
      if (visible && layoutRef.current) {
        simRef.current?.tick();
        constrain(nodes, layoutRef.current);
        paint(time, false);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, reduced, layout?.isMobile, Boolean(layout)]);

  useEffect(
    () => () => {
      simRef.current?.stop();
    },
    []
  );

  const moveHover = (event: React.PointerEvent, communityId: string, nodeId?: string) => {
    const box = arenaRef.current?.getBoundingClientRect();
    if (!box) return;
    setHover({ communityId, nodeId, x: event.clientX - box.left, y: event.clientY - box.top });
  };

  const isMobile = layout?.isMobile ?? false;
  const hoveredCell = hover ? CELLS.find((cell) => cell.id === hover.communityId) : undefined;
  const hoveredNode = hoveredCell?.nodes.find((node) => node.id === hover?.nodeId);

  return (
    <section aria-label="Research communities" data-cy="cell-arena">
      {isMobile && (
        <div className="p-4 pb-0">
          <StatsPanel stats={STATS} />
        </div>
      )}
      <div
        ref={arenaRef}
        className="relative aspect-square w-full overflow-hidden md:aspect-auto md:h-[calc(100vh-6rem)] md:min-h-[36rem]"
        style={{
          backgroundColor: '#F8FAFC',
          backgroundImage:
            'linear-gradient(#E2E8F0 1px, transparent 1px), linear-gradient(90deg, #E2E8F0 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
        onPointerLeave={() => setHover(null)}
      >
        {layout && (
          <svg
            className="absolute inset-0 h-full w-full"
            role="group"
            style={{ fontFamily: theme.typography.fontFamily }}
          >
            {nodes.map((node, index) => {
              const { cell } = node;
              const isActive = cell.status === 'active';
              const isHovered = hover?.communityId === cell.id;
              const dimmed = hover !== null && !isHovered;
              const isSelected = selectedCommunityId === cell.id;
              const { r } = node;
              const fontSize = Math.min(28, Math.max(11, r * 0.22));
              const badge = Math.min(40, Math.max(13, r * 0.3));
              const small = r <= 80;
              const badgeY = small ? -r * 0.02 : -r * 0.2;
              const nameY = small ? r * 0.52 : r * 0.2 + badge * 0.6 + fontSize * 0.5;
              const showLabels = isActive || !isMobile;
              const nameFits = !isMobile || r > 40;
              const dots = isActive ? dotPositions(cell.nodes.length, r) : [];
              const dotR = Math.min(7, Math.max(5, r * 0.06));
              const hasLogo = Boolean(cell.logoUrl);
              const border = darken(cell.color, 0.15);
              return (
                <g
                  key={cell.id}
                  ref={(element) => {
                    if (element) groupRefs.current.set(cell.id, element);
                    else groupRefs.current.delete(cell.id);
                  }}
                  transform={`translate(${node.x} ${node.y})`}
                >
                  <g className="cell-pop" style={{ animationDelay: `${index * 70}ms` }}>
                    <g
                      className="cell-hover cursor-pointer outline-none"
                      style={{
                        opacity: dimmed ? 0.6 : 1,
                        transform: `scale(${isHovered ? 1.03 : 1})`,
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${cell.name}, ${isActive ? 'active' : 'onboarding'} community`}
                      onClick={() => onSelect(cell.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onSelect(cell.id);
                        }
                      }}
                      onPointerEnter={(event) => moveHover(event, cell.id)}
                      onPointerMove={(event) => moveHover(event, cell.id, hover?.nodeId)}
                    >
                      {isSelected && (
                        <circle
                          r={r + 9}
                          fill="none"
                          stroke={theme.palette.primary.main}
                          strokeWidth={3}
                        />
                      )}
                      {isActive ? (
                        <circle
                          r={r}
                          fill={cell.color}
                          fillOpacity={0.85}
                          stroke={border}
                          strokeWidth={Math.min(6, Math.max(4, r * 0.05))}
                        />
                      ) : (
                        <circle
                          r={r}
                          fill="#FFFFFF"
                          stroke={ONBOARDING_COLOR}
                          strokeWidth={3}
                          strokeDasharray="7 5"
                        />
                      )}
                      {isActive && (
                        <>
                          {hasLogo && (
                            <g transform={`translate(0 ${badgeY})`}>
                              <circle r={badge} fill="#FFFFFF" />
                              <image
                                href={cell.logoUrl}
                                x={-badge * 0.78}
                                y={-badge * 0.78}
                                width={badge * 1.56}
                                height={badge * 1.56}
                                preserveAspectRatio="xMidYMid meet"
                              />
                            </g>
                          )}
                          {!hasLogo && (
                            <g transform={`translate(0 ${badgeY})`}>
                              <circle r={badge} fill="#FFFFFF" />
                              <text
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={badge}
                                fontWeight={700}
                                fill={border}
                              >
                                {cell.name.charAt(0).toUpperCase()}
                              </text>
                            </g>
                          )}
                          {nameFits && (
                            <text
                              y={nameY}
                              textAnchor="middle"
                              fontSize={fontSize}
                              fontWeight={700}
                              fill="#FFFFFF"
                              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.45)' }}
                            >
                              {cell.name}
                            </text>
                          )}
                          {r > 70 && cell.subjects !== undefined && (
                            <text
                              y={nameY + fontSize * 1.1}
                              textAnchor="middle"
                              fontSize={Math.max(11, fontSize * 0.55)}
                              fill="#FFFFFF"
                              style={{ textShadow: '0 1px 3px rgba(0,0,0,0.45)' }}
                            >
                              {cell.subjects.toLocaleString('en-US')} subjects
                            </text>
                          )}
                          {dots.map((dot, i) => {
                            const dotNode = cell.nodes[i];
                            return (
                              <circle
                                key={dotNode.id}
                                cx={dot.x}
                                cy={dot.y}
                                r={hover?.nodeId === dotNode.id ? dotR + 2 : dotR}
                                fill="#FFFFFF"
                                fillOpacity={0.9}
                                onPointerEnter={(event) => moveHover(event, cell.id, dotNode.id)}
                                onPointerLeave={(event) => moveHover(event, cell.id)}
                              />
                            );
                          })}
                        </>
                      )}
                      {!isActive && showLabels && (
                        <>
                          {hasLogo ? (
                            <image
                              href={cell.logoUrl}
                              x={-r * 0.62}
                              y={-r * 0.62}
                              width={r * 1.24}
                              height={r * 1.24}
                              preserveAspectRatio="xMidYMid meet"
                            />
                          ) : (
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={r * 0.8}
                              fontWeight={700}
                              fill="#CA8A04"
                            >
                              {cell.name.charAt(0).toUpperCase()}
                            </text>
                          )}
                          <text
                            y={r + 15}
                            textAnchor="middle"
                            fontSize={11}
                            fontWeight={600}
                            fill="#334155"
                            stroke="#F8FAFC"
                            strokeWidth={3}
                            paintOrder="stroke"
                          >
                            {cell.name}
                          </text>
                        </>
                      )}
                    </g>
                  </g>
                </g>
              );
            })}
          </svg>
        )}

        {!isMobile && (
          <div ref={panelRef} className="absolute left-4 top-4 z-10 w-80 max-w-[calc(100%-2rem)]">
            <StatsPanel stats={STATS} />
          </div>
        )}

        <Typography
          variant="caption"
          color="text.secondary"
          className="pointer-events-none absolute bottom-3 left-4 right-4 z-10 max-w-md !leading-snug"
          data-cy="arena-key"
        >
          Cell area = subjects · dots = nodes · smaller communities are shown at a minimum size
        </Typography>

        {hover && hoveredCell && layout && (
          <div
            className="pointer-events-none absolute z-20 w-60 rounded-lg bg-slate-900/95 p-3 text-sm text-white shadow-xl"
            style={{
              left: Math.min(hover.x + 16, layout.width - 250),
              top: Math.min(hover.y + 16, layout.height - 150),
            }}
            data-cy="arena-tooltip"
          >
            {hoveredNode ? (
              <>
                <div className="font-bold">{hoveredNode.name}</div>
                <div className="text-slate-300">
                  {hoveredNode.city}, {hoveredNode.country}
                </div>
                <div className="mt-1 text-xs text-slate-400">Node in {hoveredCell.name}</div>
              </>
            ) : (
              <>
                <div className="font-bold">{hoveredCell.name}</div>
                {hoveredCell.fullName && (
                  <div className="text-slate-300">{hoveredCell.fullName}</div>
                )}
                <div className="mt-1">
                  {hoveredCell.status === 'active' ? 'Live' : 'Joining now (onboarding)'}
                </div>
                {hoveredCell.status === 'active' ? (
                  <div className="text-slate-300">
                    {hoveredCell.subjects?.toLocaleString('en-US')} subjects ·{' '}
                    {hoveredCell.datasets?.toLocaleString('en-US')} datasets ·{' '}
                    {hoveredCell.nodes.length} {hoveredCell.nodes.length === 1 ? 'node' : 'nodes'}
                  </div>
                ) : (
                  hoveredCell.site && (
                    <div className="text-slate-300">
                      Onboarding site: {hoveredCell.site.city}, {hoveredCell.site.country}
                    </div>
                  )
                )}
                <div className="mt-1 text-xs text-slate-400">Click to see the community card</div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
