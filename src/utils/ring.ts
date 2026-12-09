import type { Community, CommunityNode, CommunityStats } from '~/utils/types';

// EXPERIMENT: geometry of the network ring, in SVG units. The proportions follow the Neurobagel
// logo: a thick annulus, a hub about a third of the outer radius, nodes sitting on the ring.
export const RING = {
  width: 1200,
  height: 940,
  cx: 600,
  cy: 470,
  outer: 290,
  hub: 112,
  communityOrbit: 225,
  communityR: 40,
  nodeOrbit: 345,
  nodeR: 9,
  labelOrbit: 388,
} as const;

// Logo gradient, sampled from src/assets/logos/neurobagel.png (bottom-left to top-right)
export const GRADIENT_FROM = '#FBA96B';
export const GRADIENT_TO = '#BF4DD0';

const DEG = Math.PI / 180;
// The 12 communities are 30 degrees apart. The first is just right of the top, so the 5 live ones
// fill the upper right and the 7 onboarding ones the rest.
const START_ANGLE = -75 * DEG;
const NODE_FAN_STEP = 4.5 * DEG;

export interface RingNode {
  node: CommunityNode;
  angle: number;
  x: number;
  y: number;
  color: string;
}

export interface RingCommunity {
  community: Community;
  stats?: CommunityStats;
  angle: number;
  x: number;
  y: number;
  nodes: RingNode[];
}

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

function hexToRgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// Colour of the logo gradient at a point of the ring: 0 at the bottom-left, 1 at the top-right
export function gradientColorAt(x: number, y: number) {
  const { cx, cy, outer } = RING;
  const t = ((x - cx) / outer - (y - cy) / outer + 2) / 4;
  const clamped = Math.min(1, Math.max(0, t));
  const [r1, g1, b1] = hexToRgb(GRADIENT_FROM);
  const [r2, g2, b2] = hexToRgb(GRADIENT_TO);
  return `rgb(${lerp(r1, r2, clamped)}, ${lerp(g1, g2, clamped)}, ${lerp(b1, b2, clamped)})`;
}

export function polar(angle: number, radius: number) {
  return { x: RING.cx + radius * Math.cos(angle), y: RING.cy + radius * Math.sin(angle) };
}

export function layoutRing(
  communities: Community[],
  nodes: CommunityNode[],
  stats: Record<string, CommunityStats>
): RingCommunity[] {
  // Live communities first, so they are grouped; the original order is kept inside each group
  const ordered = [
    ...communities.filter((community) => community.status === 'active'),
    ...communities.filter((community) => community.status === 'onboarding'),
  ];
  const step = (2 * Math.PI) / ordered.length;

  return ordered.map((community, index) => {
    const angle = START_ANGLE + index * step;
    const members = nodes.filter((node) => node.communityId === community.id);
    return {
      community,
      stats: stats[community.id],
      angle,
      ...polar(angle, RING.communityOrbit),
      nodes: members.map((node, i) => {
        const nodeAngle = angle + (i - (members.length - 1) / 2) * NODE_FAN_STEP;
        const position = polar(nodeAngle, RING.nodeOrbit);
        return {
          node,
          angle: nodeAngle,
          ...position,
          color: gradientColorAt(position.x, position.y),
        };
      }),
    };
  });
}
