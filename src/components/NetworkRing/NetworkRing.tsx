import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { avatarColor } from '~/utils/colors';
import { COMMUNITIES, COMMUNITY_STATS, NODES } from '~/utils/constants';
import { GRADIENT_FROM, GRADIENT_TO, RING, layoutRing, polar } from '~/utils/ring';
import type { RingCommunity, RingNode } from '~/utils/ring';

// EXPERIMENT: the animation is plain CSS. Every animated element has its final look by default and
// only the keyframes start from the hidden state, so reduced motion just turns them off.
const STYLES = `
@keyframes ring-fade { from { opacity: 0; } }
@keyframes ring-draw { from { stroke-dashoffset: 1; } }
@keyframes ring-pop { from { opacity: 0; transform: scale(0.2); } }
@keyframes ring-pulse { from { opacity: 0.55; transform: scale(1); } to { opacity: 0; transform: scale(1.7); } }
.ring-fade { animation: ring-fade 0.5s ease-out backwards; }
.ring-draw { stroke-dasharray: 1; animation: ring-draw 0.5s ease-out backwards; }
.ring-pop { transform-box: fill-box; transform-origin: center; animation: ring-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) backwards; }
.ring-pulse { transform-box: fill-box; transform-origin: center; animation: ring-pulse 2.4s ease-out infinite; }
.ring-item { transition: opacity 0.2s; }
@media (prefers-reduced-motion: reduce) {
  .ring-fade, .ring-draw, .ring-pop, .ring-pulse { animation: none; }
  .ring-pulse { opacity: 0; }
  .ring-item { transition: none; }
}
`;

const SPOKE_START_DELAY = 0.45;
const SPOKE_STAGGER = 0.07;

type Hovered = { kind: 'community'; id: string } | { kind: 'node'; id: string } | null;

function formatNumber(value?: number) {
  return value === undefined ? '–' : value.toLocaleString('en-US');
}

function labelPosition(entry: RingCommunity) {
  const { x, y } = polar(entry.angle, RING.labelOrbit);
  const cos = Math.cos(entry.angle);
  const sin = Math.sin(entry.angle);
  const anchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
  const dy = anchor !== 'middle' ? 0 : sin < 0 ? -34 : 20;
  return { x, y: y + dy, anchor } as const;
}

interface CommunityTooltipProps {
  entry: RingCommunity;
}

export function CommunityDetails({ entry }: CommunityTooltipProps) {
  const { community, stats, nodes } = entry;
  const isActive = community.status === 'active';
  return (
    <>
      <div className="font-bold">{community.name}</div>
      {community.fullName && <div className="text-xs text-gray-500">{community.fullName}</div>}
      <div className="mt-1 text-xs">
        {isActive ? (
          <>
            <span className="font-semibold text-green-700">Live</span> ·{' '}
            {formatNumber(stats?.subjects)} subjects · {formatNumber(stats?.datasets)} datasets ·{' '}
            {nodes.length} {nodes.length === 1 ? 'node' : 'nodes'}
          </>
        ) : (
          <>
            <span className="font-semibold text-amber-600">Onboarding</span>
            {'onboardingSite' in community && community.onboardingSite
              ? ` · first site: ${community.onboardingSite.city}, ${community.onboardingSite.country}`
              : ''}
          </>
        )}
      </div>
    </>
  );
}

interface NetworkRingProps {
  totals: { subjects: number; datasets: number };
  compact: boolean;
  selectedCommunityId: string | null;
  onCommunityClick: (communityId: string) => void;
}

export function NetworkRing({
  totals,
  compact,
  selectedCommunityId,
  onCommunityClick,
}: NetworkRingProps) {
  const entries = useMemo(() => layoutRing(COMMUNITIES, NODES, COMMUNITY_STATS), []);
  const [hovered, setHovered] = useState<Hovered>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const counts = useCountUp(totals);

  const activeCommunityId =
    hovered?.kind === 'community'
      ? hovered.id
      : hovered?.kind === 'node'
        ? (NODES.find((node) => node.id === hovered.id)?.communityId ?? null)
        : null;
  const dimmed = (communityId: string) =>
    activeCommunityId !== null && activeCommunityId !== communityId;

  const handleMove = (event: ReactMouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  };

  const { cx, cy, outer, hub } = RING;
  const viewBox = compact
    ? `${cx - outer - 12} ${cy - outer - 12} ${2 * outer + 24} ${2 * outer + 24}`
    : `0 0 ${RING.width} ${RING.height}`;

  const hoveredEntry =
    hovered?.kind === 'community' ? entries.find((e) => e.community.id === hovered.id) : undefined;
  let hoveredNode: RingNode | undefined;
  if (hovered?.kind === 'node') {
    hoveredNode = entries.flatMap((e) => e.nodes).find((n) => n.node.id === hovered.id);
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full"
      onMouseMove={handleMove}
      onMouseLeave={() => setHovered(null)}
      data-cy="network-ring"
    >
      <style>{STYLES}</style>
      <svg
        viewBox={viewBox}
        className="block h-full w-full"
        role="group"
        aria-label="Network of Neurobagel communities and federated nodes"
      >
        <defs>
          <linearGradient
            id="ring-gradient"
            gradientUnits="userSpaceOnUse"
            x1={cx - outer}
            y1={cy + outer}
            x2={cx + outer}
            y2={cy - outer}
          >
            <stop offset="0" stopColor={GRADIENT_FROM} />
            <stop offset="1" stopColor={GRADIENT_TO} />
          </linearGradient>
          <radialGradient id="ring-glow">
            <stop offset="0.55" stopColor={GRADIENT_TO} stopOpacity="0.14" />
            <stop offset="0.8" stopColor={GRADIENT_FROM} stopOpacity="0.07" />
            <stop offset="1" stopColor={GRADIENT_FROM} stopOpacity="0" />
          </radialGradient>
          <clipPath id="ring-disc">
            <circle cx={cx} cy={cy} r={outer} />
          </clipPath>
          {entries.map((entry) => (
            <clipPath key={entry.community.id} id={`logo-${entry.community.id}`}>
              <circle cx={entry.x} cy={entry.y} r={RING.communityR - 7} />
            </clipPath>
          ))}
        </defs>

        <circle cx={cx} cy={cy} r={outer * 1.55} fill="url(#ring-glow)" />

        {/* the ring: a stroked circle is an annulus from the hub edge to the outer radius */}
        <circle
          className="ring-fade"
          cx={cx}
          cy={cy}
          r={(outer + hub) / 2}
          fill="none"
          stroke="url(#ring-gradient)"
          strokeWidth={outer - hub}
        />

        {/* federated nodes: thin lines to their community, then the dots */}
        {!compact &&
          entries.map((entry, index) => {
            const delay = SPOKE_START_DELAY + entries.length * SPOKE_STAGGER + 0.15;
            return (
              <g
                key={entry.community.id}
                className="ring-item"
                opacity={dimmed(entry.community.id) ? 0.2 : 1}
                style={{ animationDelay: `${delay + index * 0.02}s` }}
              >
                {entry.nodes.map((n) => (
                  <g key={n.node.id}>
                    <line
                      x1={entry.x}
                      y1={entry.y}
                      x2={n.x}
                      y2={n.y}
                      stroke={n.color}
                      strokeWidth={activeCommunityId === entry.community.id ? 3.5 : 2.5}
                      opacity="0.65"
                    />
                    <line
                      x1={entry.x}
                      y1={entry.y}
                      x2={n.x}
                      y2={n.y}
                      stroke="#fff"
                      strokeWidth={activeCommunityId === entry.community.id ? 3.5 : 2.5}
                      opacity="0.85"
                      clipPath="url(#ring-disc)"
                    />
                    <g
                      className="ring-pop"
                      style={{ animationDelay: `${delay + index * 0.02}s`, cursor: 'default' }}
                      onMouseEnter={() => setHovered({ kind: 'node', id: n.node.id })}
                      onMouseLeave={() => setHovered(null)}
                    >
                      <circle cx={n.x} cy={n.y} r={RING.nodeR + 8} fill="transparent" />
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={
                          hovered?.kind === 'node' && hovered.id === n.node.id
                            ? RING.nodeR + 3
                            : RING.nodeR
                        }
                        fill="#fff"
                        stroke={n.color}
                        strokeWidth="5"
                      />
                    </g>
                  </g>
                ))}
              </g>
            );
          })}

        {/* spokes from the hub to every community */}
        {entries.map((entry, index) => {
          const isActive = entry.community.status === 'active';
          const highlighted = activeCommunityId === entry.community.id;
          const delay = SPOKE_START_DELAY + index * SPOKE_STAGGER;
          const start = polar(entry.angle, hub - 10);
          return (
            <line
              key={entry.community.id}
              className={`ring-item ${isActive ? 'ring-draw' : 'ring-fade'}`}
              pathLength={1}
              x1={start.x}
              y1={start.y}
              x2={entry.x}
              y2={entry.y}
              stroke="#fff"
              strokeWidth={highlighted ? 18 : isActive ? 13 : 8}
              strokeLinecap="round"
              strokeDasharray={isActive ? undefined : '0.06 0.05'}
              opacity={dimmed(entry.community.id) ? 0.3 : 1}
              style={{ animationDelay: `${delay}s` }}
            />
          );
        })}

        {/* hub */}
        <circle className="ring-fade" cx={cx} cy={cy} r={hub} fill="#fff" />
        <g textAnchor="middle" className="ring-fade" style={{ animationDelay: '0.2s' }}>
          <text
            x={cx}
            y={cy - 52}
            fontSize="17"
            fontWeight="700"
            letterSpacing="3"
            fill={GRADIENT_TO}
          >
            NEUROBAGEL
          </text>
          <text x={cx} y={cy - 8} fontSize="38" fontWeight="800" fill="#1f2937">
            {formatNumber(counts.subjects)}
          </text>
          <text x={cx} y={cy + 14} fontSize="15" fill="#6b7280">
            subjects
          </text>
          <text x={cx} y={cy + 52} fontSize="26" fontWeight="800" fill="#1f2937">
            {formatNumber(counts.datasets)}
          </text>
          <text x={cx} y={cy + 72} fontSize="15" fill="#6b7280">
            datasets
          </text>
        </g>

        {/* communities */}
        {entries.map((entry, index) => {
          const { community } = entry;
          const isActive = community.status === 'active';
          const delay = SPOKE_START_DELAY + index * SPOKE_STAGGER + 0.35;
          const highlighted = activeCommunityId === community.id;
          const isSelected = selectedCommunityId === community.id;
          const label = labelPosition(entry);
          return (
            <g
              key={community.id}
              className="ring-item"
              opacity={dimmed(community.id) ? 0.35 : 1}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              aria-label={`${community.name}, ${isActive ? 'live' : 'onboarding'} community`}
              onMouseEnter={() => setHovered({ kind: 'community', id: community.id })}
              onFocus={() => setHovered({ kind: 'community', id: community.id })}
              onBlur={() => setHovered(null)}
              onClick={() => onCommunityClick(community.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onCommunityClick(community.id);
                }
              }}
            >
              {!isActive && (
                <circle
                  className="ring-pulse"
                  cx={entry.x}
                  cy={entry.y}
                  r={RING.communityR}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="4"
                  style={{ animationDelay: `${index * 0.3}s` }}
                />
              )}
              <g className="ring-pop" style={{ animationDelay: `${delay}s` }}>
                <circle
                  cx={entry.x}
                  cy={entry.y}
                  r={RING.communityR + (highlighted ? 6 : 0)}
                  fill="#fff"
                  stroke={isSelected ? '#7c3aed' : isActive ? 'none' : GRADIENT_TO}
                  strokeWidth={isSelected ? 5 : 3}
                  strokeDasharray={!isActive && !isSelected ? '7 6' : undefined}
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(80, 20, 90, 0.25))' }}
                />
                {community.logoUrl ? (
                  <image
                    href={community.logoUrl}
                    x={entry.x - RING.communityR + 7}
                    y={entry.y - RING.communityR + 7}
                    width={2 * (RING.communityR - 7)}
                    height={2 * (RING.communityR - 7)}
                    preserveAspectRatio="xMidYMid meet"
                    clipPath={`url(#logo-${community.id})`}
                  />
                ) : (
                  <>
                    <circle
                      cx={entry.x}
                      cy={entry.y}
                      r={RING.communityR - 8}
                      fill={avatarColor(community.id)}
                    />
                    <text
                      x={entry.x}
                      y={entry.y + 10}
                      textAnchor="middle"
                      fontSize="28"
                      fontWeight="700"
                      fill="#fff"
                    >
                      {community.name.charAt(0).toUpperCase()}
                    </text>
                  </>
                )}
              </g>
              {!compact && (
                <g
                  className="ring-fade"
                  style={{ animationDelay: `${delay + 0.2}s` }}
                  textAnchor={label.anchor}
                  fontWeight={highlighted ? 800 : 700}
                >
                  <text x={label.x} y={label.y} fontSize="23" fill="#1f2937">
                    {community.name}
                  </text>
                  <text
                    x={label.x}
                    y={label.y + 23}
                    fontSize="18"
                    fill={isActive ? '#6b7280' : '#d97706'}
                  >
                    {isActive ? `${formatNumber(entry.stats?.subjects)} subjects` : 'onboarding'}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Tooltip, only where there is a pointer; on small screens the hero shows a details panel */}
      {!compact && (hoveredEntry || hoveredNode) && (
        <div
          className="pointer-events-none absolute z-10 max-w-64 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm shadow-lg"
          style={{ left: pointer.x + 14, top: pointer.y + 14 }}
        >
          {hoveredEntry && <CommunityDetails entry={hoveredEntry} />}
          {hoveredNode && (
            <>
              <div className="font-bold">{hoveredNode.node.name}</div>
              <div className="text-xs text-gray-600">
                {hoveredNode.node.city}, {hoveredNode.node.country}
              </div>
              <div className="text-xs text-gray-500">
                Federated node ·{' '}
                {COMMUNITIES.find((c) => c.id === hoveredNode.node.communityId)?.name}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Counts the hub numbers up while the ring draws itself; reduced motion shows the totals at once
function useCountUp(totals: { subjects: number; datasets: number }) {
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const duration = 1600;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return {
    subjects: Math.round(totals.subjects * progress),
    datasets: Math.round(totals.datasets * progress),
  };
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
